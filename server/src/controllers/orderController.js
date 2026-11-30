/**
 * orderController.js — Server-side order creation, price/stock verification, and customer order history
 */

const crypto = require('crypto');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { AppError } = require('../middleware/errorHandler');
const { notifyNewOrder } = require('../utils/telegramNotify');

const orderItemInputSchema = z.object({
  productId: z.string().trim().min(1, 'Mahsulot ID si koʻrsatilmagan.'),
  variantId: z.string().trim().optional().or(z.literal('')),
  size: z.string().trim().optional().or(z.literal('')),
  color: z.string().trim().optional().or(z.literal('')),
  qty: z.coerce.number().int().min(1, 'Miqdor kamida 1 boʻlishi kerak.').max(50, 'Bir pozitsiya uchun maksimal 50 dona.')
});

const createOrderSchema = z.object({
  customer_name: z
    .string({ required_error: 'Ismingizni kiriting.' })
    .trim()
    .min(2, 'Ism kamida 2 ta belgidan iborat boʻlishi kerak.')
    .max(100, 'Ism juda uzun.'),
  phone: z
    .string({ required_error: 'Telefon raqamingizni kiriting.' })
    .trim()
    .min(9, 'Telefon raqami notoʻgʻri.')
    .max(25, 'Telefon raqami juda uzun.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Elektron pochta manzili notoʻgʻri.')
    .optional()
    .or(z.literal(''))
    .nullable(),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  address: z
    .string({ required_error: 'Yetkazib berish manzilini kiriting.' })
    .trim()
    .min(4, 'Manzil kamida 4 ta belgidan iborat boʻlishi kerak.')
    .max(240, 'Manzil juda uzun.'),
  note: z.string().trim().max(500, 'Izoh juda uzun.').optional().or(z.literal('')),
  payment_method: z.enum(['cod', 'card_on_delivery']).default('cod'),
  items: z.array(orderItemInputSchema).min(1, 'Savatingiz boʻsh.')
});

function generateOrderNumber(db) {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  for (let i = 0; i < 10; i++) {
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `ORD-${yyyy}${mm}${dd}-${rand}`;
    const exists = db.prepare('SELECT id FROM orders WHERE number = ?').get(candidate);
    if (!exists) return candidate;
  }
  return `ORD-${yyyy}${mm}${dd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function getShippingConfig(db) {
  const rows = db
    .prepare("SELECT key, value FROM settings WHERE key IN ('shipping_flat', 'free_shipping_threshold')")
    .all();
  const map = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  return {
    shippingFlat: Number.isFinite(map.shipping_flat) ? map.shipping_flat : 30000,
    freeThreshold: Number.isFinite(map.free_shipping_threshold) ? map.free_shipping_threshold : 1000000
  };
}

function hydrateOrderItems(db, orderIds) {
  if (!orderIds.length) return new Map();
  const placeholders = orderIds.map(() => '?').join(', ');
  const rows = db
    .prepare(`SELECT id, order_id, product_id, variant_id, name_snapshot, size, color, unit_price, qty FROM order_items WHERE order_id IN (${placeholders})`)
    .all(...orderIds);

  const map = new Map();
  rows.forEach((row) => {
    if (!map.has(row.order_id)) map.set(row.order_id, []);
    map.get(row.order_id).push(row);
  });
  return map;
}

/**
 * Restore variant stock when an order is cancelled
 * @param {import('better-sqlite3').Database} db
 * @param {string} orderId
 */
function restoreOrderStock(db, orderId) {
  const items = db
    .prepare('SELECT variant_id, qty FROM order_items WHERE order_id = ? AND variant_id IS NOT NULL')
    .all(orderId);
  const stmt = db.prepare('UPDATE variants SET stock = stock + ? WHERE id = ?');
  items.forEach((item) => {
    stmt.run(item.qty, item.variant_id);
  });
}

/**
 * POST /api/orders
 * Supports both guest and authenticated checkout.
 * Recalculates prices from DB and atomically decrements variant stock.
 */
function createOrder(req, res, next) {
  try {
    const parsed = createOrderSchema.parse(req.body);
    const db = getDb();

    const fullAddress = parsed.city
      ? `${parsed.city}, ${parsed.address}`
      : parsed.address;

    const createTx = db.transaction(() => {
      const orderId = `ord-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const orderNumber = generateOrderNumber(db);

      const getProduct = db.prepare('SELECT id, name, price, is_active FROM products WHERE id = ?');
      const getVariantById = db.prepare('SELECT id, product_id, size, color_name, stock FROM variants WHERE id = ? AND product_id = ?');
      const getVariantByAttrs = db.prepare('SELECT id, product_id, size, color_name, stock FROM variants WHERE product_id = ? AND size = ? AND color_name = ?');
      const decrementStock = db.prepare('UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?');

      let subtotal = 0;
      const preparedItems = [];

      parsed.items.forEach((item, idx) => {
        const product = getProduct.get(item.productId);
        if (!product || !product.is_active) {
          throw new AppError(400, 'PRODUCT_UNAVAILABLE', 'Tanlangan mahsulotlardan biri hozirda mavjud emas.');
        }

        let variant = null;
        if (item.variantId) {
          variant = getVariantById.get(item.variantId, product.id);
        }
        if (!variant && item.size && item.color) {
          variant = getVariantByAttrs.get(product.id, item.size, item.color);
        }
        if (!variant) {
          throw new AppError(400, 'VARIANT_NOT_FOUND', `"${product.name}" uchun tanlangan variant topilmadi.`);
        }

        if (variant.stock < item.qty) {
          throw new AppError(
            409,
            'OUT_OF_STOCK',
            `"${product.name}" (${variant.size}, ${variant.color_name}) uchun omborda yetarli zaxira yoʻq (qolgan: ${variant.stock} dona).`
          );
        }

        const stockUpdate = decrementStock.run(item.qty, variant.id, item.qty);
        if (stockUpdate.changes === 0) {
          throw new AppError(409, 'OUT_OF_STOCK', `"${product.name}" zaxirasi yetarli emas.`);
        }

        const unitPrice = Number(product.price);
        subtotal += unitPrice * item.qty;

        preparedItems.push({
          id: `oi-${Date.now()}-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`,
          order_id: orderId,
          product_id: product.id,
          variant_id: variant.id,
          name_snapshot: product.name,
          size: variant.size,
          color: variant.color_name,
          unit_price: unitPrice,
          qty: item.qty
        });
      });

      const { shippingFlat, freeThreshold } = getShippingConfig(db);
      const shipping = freeThreshold > 0 && subtotal >= freeThreshold ? 0 : shippingFlat;
      const total = subtotal + shipping;

      db.prepare(`
        INSERT INTO orders (
          id, number, user_id, customer_name, phone, email, address, note,
          status, payment_method, subtotal, shipping, total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?)
      `).run(
        orderId,
        orderNumber,
        req.user ? req.user.id : null,
        parsed.customer_name,
        parsed.phone,
        parsed.email || null,
        fullAddress,
        parsed.note || null,
        parsed.payment_method,
        subtotal,
        shipping,
        total
      );

      const insertItem = db.prepare(`
        INSERT INTO order_items (
          id, order_id, product_id, variant_id, name_snapshot, size, color, unit_price, qty
        ) VALUES (@id, @order_id, @product_id, @variant_id, @name_snapshot, @size, @color, @unit_price, @qty)
      `);
      preparedItems.forEach((oi) => insertItem.run(oi));

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      return {
        ...createdOrder,
        items: preparedItems
      };
    });

    const order = createTx();

    // Non-blocking Telegram notification to admin
    notifyNewOrder(order);

    return res.status(201).json({
      ok: true,
      data: { order }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/orders/mine
 * Lists orders belonging to the authenticated user
 */
function getMyOrders(req, res) {
  const db = getDb();
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY datetime(created_at) DESC, rowid DESC')
    .all(req.user.id);

  const itemsMap = hydrateOrderItems(
    db,
    orders.map((o) => o.id)
  );

  const enriched = orders.map((o) => ({
    ...o,
    items: itemsMap.get(o.id) || []
  }));

  return res.json({
    ok: true,
    data: { orders: enriched }
  });
}

/**
 * GET /api/orders/:id
 * Returns a single order by id or number, strictly enforcing ownership (or admin)
 */
function getOrderById(req, res, next) {
  try {
    const { id } = req.params;
    const db = getDb();

    const order = db
      .prepare('SELECT * FROM orders WHERE id = ? OR number = ?')
      .get(id, id);

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Buyurtma topilmadi.');
    }

    const isOwner = order.user_id !== null && order.user_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      throw new AppError(403, 'FORBIDDEN', 'Bu buyurtmani koʻrish huquqingiz yoʻq.');
    }

    const items = db
      .prepare('SELECT id, order_id, product_id, variant_id, name_snapshot, size, color, unit_price, qty FROM order_items WHERE order_id = ?')
      .all(order.id);

    return res.json({
      ok: true,
      data: {
        order: {
          ...order,
          items
        }
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  restoreOrderStock
};
