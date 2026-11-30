/**
 * adminController.js — Admin Dashboard, Products, Categories, Orders, Customers, Settings & Image Upload
 * All endpoints are guarded by requireAdmin middleware.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { AppError } = require('../middleware/errorHandler');
const { restoreOrderStock } = require('./orderController');
const { getTelegramConfig, sendTelegramText } = require('../utils/telegramNotify');

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const variantInputSchema = z.object({
  id: z.string().trim().optional(),
  size: z.string().trim().min(1, 'Oʻlchamni kiriting.'),
  color_name: z.string().trim().min(1, 'Rang nomini kiriting.'),
  color_hex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Rang kodi #RRGGBB formatda boʻlishi kerak.'),
  sku: z.string().trim().optional().or(z.literal('')),
  stock: z.coerce.number().int().min(0, 'Zaxira manfiy boʻlishi mumkin emas.')
});

const productSchema = z.object({
  name: z.string().trim().min(2, 'Mahsulot nomi kamida 2 ta belgi boʻlishi kerak.').max(140),
  slug: z.string().trim().min(2, 'Slug kamida 2 ta belgi boʻlishi kerak.').max(140),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  details: z.string().trim().max(2000).optional().or(z.literal('')),
  category_id: z.string().trim().min(1, 'Kategoriyani tanlang.'),
  price: z.coerce.number().int().min(1000, 'Narx kamida 1000 soʻm boʻlishi kerak.'),
  compare_price: z.coerce.number().int().min(0).optional().nullable(),
  badge: z.string().trim().max(40).optional().nullable().or(z.literal('')),
  is_active: z.boolean().optional().default(true),
  images: z.array(z.string().trim().min(1)).default([]),
  variants: z.array(variantInputSchema).min(1, 'Kamida bitta variant qoʻshing.')
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Kategoriya nomi kamida 2 ta belgi boʻlishi kerak.').max(80),
  slug: z.string().trim().min(2, 'Slug kamida 2 ta belgi boʻlishi kerak.').max(80),
  description: z.string().trim().max(400).optional().or(z.literal('')),
  image: z.string().trim().optional().nullable().or(z.literal('')),
  sort_order: z.coerce.number().int().min(0).default(0)
});

const updateOrderSchema = z.object({
  status: z.enum(['new', 'processing', 'shipped', 'delivered', 'cancelled']),
  internal_note: z.string().trim().max(1000).optional().nullable().or(z.literal(''))
});

const settingsSchema = z.object({
  brand_name: z.string().trim().min(2).max(60),
  contact_phone: z.string().trim().min(5).max(30),
  shipping_flat: z.coerce.number().int().min(0),
  free_shipping_threshold: z.coerce.number().int().min(0)
});

/* ==========================================================================
   Dashboard
   ========================================================================== */

function getDashboard(req, res) {
  const db = getDb();

  const todayStats = db.prepare(`
    SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS revenue
    FROM orders
    WHERE date(created_at) = date('now') AND status != 'cancelled'
  `).get();

  const weekStats = db.prepare(`
    SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS revenue
    FROM orders
    WHERE datetime(created_at) >= datetime('now', '-7 days') AND status != 'cancelled'
  `).get();

  const recentOrders = db.prepare(`
    SELECT id, number, customer_name, phone, total, status, created_at
    FROM orders
    ORDER BY datetime(created_at) DESC, rowid DESC
    LIMIT 6
  `).all();

  const lowStock = db.prepare(`
    SELECT v.id, v.size, v.color_name, v.stock, p.id AS product_id, p.name AS product_name
    FROM variants v
    JOIN products p ON p.id = v.product_id
    WHERE v.stock <= 3 AND p.is_active = 1
    ORDER BY v.stock ASC, p.name ASC
    LIMIT 10
  `).all();

  return res.json({
    ok: true,
    data: {
      today: todayStats,
      week: weekStats,
      recentOrders,
      lowStock
    }
  });
}

/* ==========================================================================
   Image Upload (Multer memory + Sharp WebP)
   ========================================================================== */

async function uploadImage(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError(400, 'NO_FILE', 'Rasm fayli tanlanmadi.');
    }

    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}.webp`;
    const outputPath = path.join(UPLOADS_DIR, filename);

    await sharp(req.file.buffer)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(outputPath);

    return res.status(201).json({
      ok: true,
      data: {
        url: `/uploads/${filename}`
      }
    });
  } catch (err) {
    return next(err);
  }
}

/* ==========================================================================
   Products CRUD
   ========================================================================== */

function listProducts(req, res) {
  const db = getDb();
  const { search = '', category = '' } = req.query;

  const where = [];
  const params = [];

  if (search && String(search).trim()) {
    where.push('(LOWER(p.name) LIKE ? OR LOWER(p.slug) LIKE ?)');
    const q = `%${String(search).trim().toLowerCase()}%`;
    params.push(q, q);
  }
  if (category && category !== 'all') {
    where.push('p.category_id = ?');
    params.push(category);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const products = db.prepare(`
    SELECT p.*, c.name AS category_name,
      (SELECT COALESCE(SUM(v.stock), 0) FROM variants v WHERE v.product_id = p.id) AS total_stock,
      (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1) AS primary_image
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    ${whereSql}
    ORDER BY datetime(p.created_at) DESC, p.rowid DESC
  `).all(...params);

  return res.json({ ok: true, data: { products } });
}

function getProduct(req, res, next) {
  try {
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    }

    const images = db
      .prepare('SELECT id, url, alt, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC')
      .all(product.id);
    const variants = db
      .prepare('SELECT id, size, color_name, color_hex, sku, stock FROM variants WHERE product_id = ? ORDER BY id ASC')
      .all(product.id);

    return res.json({
      ok: true,
      data: {
        product: {
          ...product,
          is_active: Boolean(product.is_active),
          images: images.map(i => i.url),
          variants
        }
      }
    });
  } catch (err) {
    return next(err);
  }
}

function createProduct(req, res, next) {
  try {
    const parsed = productSchema.parse(req.body);
    const db = getDb();

    const dup = db.prepare('SELECT id FROM products WHERE slug = ?').get(parsed.slug);
    if (dup) {
      throw new AppError(409, 'SLUG_EXISTS', 'Bu slug bilan mahsulot allaqachon mavjud.');
    }

    const productId = `prod-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;

    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO products (id, slug, name, description, details, category_id, price, compare_price, badge, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        productId,
        parsed.slug,
        parsed.name,
        parsed.description || '',
        parsed.details || '',
        parsed.category_id,
        parsed.price,
        parsed.compare_price || null,
        parsed.badge || null,
        parsed.is_active ? 1 : 0
      );

      const insImg = db.prepare('INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)');
      parsed.images.forEach((url, idx) => insImg.run(productId, url, parsed.name, idx + 1));

      const insVar = db.prepare(`
        INSERT INTO variants (id, product_id, size, color_name, color_hex, sku, stock)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      parsed.variants.forEach((v, idx) => {
        const vid = v.id && v.id.trim() ? v.id.trim() : `var-${Date.now()}-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`;
        insVar.run(
          vid,
          productId,
          v.size,
          v.color_name,
          v.color_hex,
          v.sku || `${productId}-${v.size}`.toUpperCase(),
          v.stock
        );
      });
    });

    tx();
    return res.status(201).json({ ok: true, data: { id: productId } });
  } catch (err) {
    return next(err);
  }
}

function updateProduct(req, res, next) {
  try {
    const parsed = productSchema.parse(req.body);
    const db = getDb();
    const { id } = req.params;

    const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    }

    const dup = db.prepare('SELECT id FROM products WHERE slug = ? AND id != ?').get(parsed.slug, id);
    if (dup) {
      throw new AppError(409, 'SLUG_EXISTS', 'Bu slug boshqa mahsulotda ishlatilgan.');
    }

    const tx = db.transaction(() => {
      db.prepare(`
        UPDATE products
        SET slug = ?, name = ?, description = ?, details = ?, category_id = ?,
            price = ?, compare_price = ?, badge = ?, is_active = ?
        WHERE id = ?
      `).run(
        parsed.slug,
        parsed.name,
        parsed.description || '',
        parsed.details || '',
        parsed.category_id,
        parsed.price,
        parsed.compare_price || null,
        parsed.badge || null,
        parsed.is_active ? 1 : 0,
        id
      );

      db.prepare('DELETE FROM product_images WHERE product_id = ?').run(id);
      const insImg = db.prepare('INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)');
      parsed.images.forEach((url, idx) => insImg.run(id, url, parsed.name, idx + 1));

      db.prepare('DELETE FROM variants WHERE product_id = ?').run(id);
      const insVar = db.prepare(`
        INSERT INTO variants (id, product_id, size, color_name, color_hex, sku, stock)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      parsed.variants.forEach((v, idx) => {
        const vid = v.id && v.id.trim() ? v.id.trim() : `var-${Date.now()}-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`;
        insVar.run(
          vid,
          id,
          v.size,
          v.color_name,
          v.color_hex,
          v.sku || `${id}-${v.size}`.toUpperCase(),
          v.stock
        );
      });
    });

    tx();
    return res.json({ ok: true, data: { id } });
  } catch (err) {
    return next(err);
  }
}

function toggleProductActive(req, res, next) {
  try {
    const db = getDb();
    const product = db.prepare('SELECT id, is_active FROM products WHERE id = ?').get(req.params.id);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    }
    const nextActive = product.is_active ? 0 : 1;
    db.prepare('UPDATE products SET is_active = ? WHERE id = ?').run(nextActive, product.id);
    return res.json({ ok: true, data: { id: product.id, is_active: Boolean(nextActive) } });
  } catch (err) {
    return next(err);
  }
}

function deleteProduct(req, res, next) {
  try {
    const db = getDb();
    const { id } = req.params;
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    }

    const orderRef = db.prepare('SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?').get(id);
    if (orderRef && orderRef.count > 0) {
      db.prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(id);
      return res.json({
        ok: true,
        data: {
          deleted: false,
          deactivated: true,
          message: 'Bu mahsulot boʻyicha buyurtmalar mavjudligi sababli oʻchirilmadi, nofaol holatga oʻtkazildi.'
        }
      });
    }

    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    return res.json({ ok: true, data: { deleted: true, deactivated: false } });
  } catch (err) {
    return next(err);
  }
}

/* ==========================================================================
   Categories CRUD
   ========================================================================== */

function listCategories(_req, res) {
  const db = getDb();
  const categories = db.prepare(`
    SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
    FROM categories c
    ORDER BY c.sort_order ASC, c.name ASC
  `).all();
  return res.json({ ok: true, data: { categories } });
}

function createCategory(req, res, next) {
  try {
    const parsed = categorySchema.parse(req.body);
    const db = getDb();

    const dup = db.prepare('SELECT id FROM categories WHERE slug = ?').get(parsed.slug);
    if (dup) {
      throw new AppError(409, 'SLUG_EXISTS', 'Bu slug bilan kategoriya mavjud.');
    }

    const id = parsed.slug;
    db.prepare('INSERT INTO categories (id, slug, name, description, image, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, parsed.slug, parsed.name, parsed.description || '', parsed.image || null, parsed.sort_order);

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    return res.status(201).json({ ok: true, data: { category } });
  } catch (err) {
    return next(err);
  }
}

function updateCategory(req, res, next) {
  try {
    const parsed = categorySchema.parse(req.body);
    const db = getDb();
    const { id } = req.params;

    const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategoriya topilmadi.');
    }

    const dup = db.prepare('SELECT id FROM categories WHERE slug = ? AND id != ?').get(parsed.slug, id);
    if (dup) {
      throw new AppError(409, 'SLUG_EXISTS', 'Bu slug boshqa kategoriyada ishlatilgan.');
    }

    db.prepare('UPDATE categories SET slug = ?, name = ?, description = ?, image = ?, sort_order = ? WHERE id = ?')
      .run(parsed.slug, parsed.name, parsed.description || '', parsed.image || null, parsed.sort_order, id);

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    return res.json({ ok: true, data: { category } });
  } catch (err) {
    return next(err);
  }
}

function deleteCategory(req, res, next) {
  try {
    const db = getDb();
    const { id } = req.params;
    const countRow = db.prepare('SELECT COUNT(*) AS count FROM products WHERE category_id = ?').get(id);
    if (countRow && countRow.count > 0) {
      throw new AppError(409, 'CATEGORY_IN_USE', 'Bu kategoriyada mahsulotlar mavjud. Avval ularni boshqa kategoriyaga oʻtkazing.');
    }

    const resDel = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    if (resDel.changes === 0) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategoriya topilmadi.');
    }
    return res.json({ ok: true, data: { deletedId: id } });
  } catch (err) {
    return next(err);
  }
}

/* ==========================================================================
   Orders Management
   ========================================================================== */

function listOrders(req, res) {
  const db = getDb();
  const { status = '', date = '' } = req.query;

  const where = [];
  const params = [];

  if (status && status !== 'all') {
    where.push('status = ?');
    params.push(status);
  }
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    where.push('date(created_at) = ?');
    params.push(date);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orders = db.prepare(`
    SELECT o.*, (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS items_count
    FROM orders o
    ${whereSql}
    ORDER BY datetime(o.created_at) DESC, o.rowid DESC
  `).all(...params);

  return res.json({ ok: true, data: { orders } });
}

function getOrderDetail(req, res, next) {
  try {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Buyurtma topilmadi.');
    }
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    return res.json({ ok: true, data: { order: { ...order, items } } });
  } catch (err) {
    return next(err);
  }
}

function updateOrder(req, res, next) {
  try {
    const parsed = updateOrderSchema.parse(req.body);
    const db = getDb();
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Buyurtma topilmadi.');
    }

    if (existing.status === 'cancelled' && parsed.status !== 'cancelled') {
      throw new AppError(400, 'ORDER_CANCELLED', 'Bekor qilingan buyurtma holatini qayta faollashtirib boʻlmaydi.');
    }

    const tx = db.transaction(() => {
      if (existing.status !== 'cancelled' && parsed.status === 'cancelled') {
        restoreOrderStock(db, id);
      }

      db.prepare('UPDATE orders SET status = ?, internal_note = ? WHERE id = ?')
        .run(parsed.status, parsed.internal_note || null, id);
    });

    tx();
    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);

    return res.json({ ok: true, data: { order: { ...updated, items } } });
  } catch (err) {
    return next(err);
  }
}

/* ==========================================================================
   Customers (Read-only)
   ========================================================================== */

function listCustomers(_req, res) {
  const db = getDb();
  const customers = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.created_at,
      COUNT(o.id) AS orders_count,
      COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY datetime(u.created_at) DESC
  `).all();

  return res.json({ ok: true, data: { customers } });
}

/* ==========================================================================
   Settings
   ========================================================================== */

function getSettings(_req, res) {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = Object.fromEntries(rows.map(r => [r.key, r.value]));
  const tg = getTelegramConfig();
  return res.json({
    ok: true,
    data: {
      settings: {
        brand_name: map.brand_name || 'VALENZO',
        contact_phone: map.contact_phone || '+998 90 331 02 39',
        shipping_flat: Number(map.shipping_flat ?? 30000),
        free_shipping_threshold: Number(map.free_shipping_threshold ?? 1000000),
        telegram_configured: tg.configured
      }
    }
  });
}

async function testTelegramNotification(_req, res, next) {
  try {
    const tg = getTelegramConfig();
    if (!tg.configured) {
      throw new AppError(
        400,
        'TELEGRAM_NOT_CONFIGURED',
        'server/.env faylida TELEGRAM_BOT_TOKEN va TELEGRAM_ADMIN_CHAT_ID qiymatlarini kiriting.'
      );
    }

    try {
      await sendTelegramText('<b>VALENZO:</b> Telegram buyurtma xabarnomasi muvaffaqiyatli ulandi.');
    } catch (tgErr) {
      throw new AppError(
        400,
        'TELEGRAM_SEND_FAILED',
        `Telegram ga xabar yuborilmadi (${tgErr.message}). Botga Telegramʼda /start bosganingizni tekshiring.`
      );
    }

    return res.json({
      ok: true,
      data: { message: 'Sinov xabari Telegram ga yuborildi.' }
    });
  } catch (err) {
    return next(err);
  }
}

function updateSettings(req, res, next) {
  try {
    const parsed = settingsSchema.parse(req.body);
    const db = getDb();

    const upsert = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    const tx = db.transaction(() => {
      upsert.run('brand_name', parsed.brand_name);
      upsert.run('contact_phone', parsed.contact_phone);
      upsert.run('shipping_flat', String(parsed.shipping_flat));
      upsert.run('free_shipping_threshold', String(parsed.free_shipping_threshold));
    });
    tx();

    return res.json({ ok: true, data: { settings: parsed } });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  uploadImage,
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  toggleProductActive,
  deleteProduct,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listOrders,
  getOrderDetail,
  updateOrder,
  listCustomers,
  getSettings,
  updateSettings,
  testTelegramNotification
};
