/**
 * api.js — Central Data & API Layer
 * All pages interact with data ONLY through this module.
 * Currently reads from data/products.json & localStorage; later seamlessly connects to backend API.
 */

import { CONFIG } from './config.js';

const ORDERS_STORAGE_KEY = 'store_orders_v1';
let cachedData = null;

async function loadData() {
  if (cachedData) {
    return cachedData;
  }
  try {
    const res = await fetch('/data/products.json');
    if (!res.ok) {
      throw new Error(`Failed to load data: ${res.status}`);
    }
    cachedData = await res.json();
    return cachedData;
  } catch (err) {
    console.error('API Error: Unable to fetch products.json', err);
    return { categories: [], products: [] };
  }
}

/**
 * Get all available categories
 * @returns {Promise<Array>}
 */
export async function getCategories() {
  const data = await loadData();
  return data.categories || [];
}

/**
 * Query products with optional filters, sorting, and pagination
 * @param {Object} params - { category, sort, search, badge, limit, offset }
 * @returns {Promise<{ products: Array, total: number }>}
 */
export async function getProducts(params = {}) {
  const data = await loadData();
  let items = [...(data.products || [])];

  // 1. Filter by category
  if (params.category && params.category !== 'all') {
    items = items.filter(p => p.category === params.category || p.category_name?.toLowerCase() === params.category.toLowerCase());
  }

  // 2. Filter by search query
  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    items = items.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.description.toLowerCase().includes(q)
    );
  }

  // 3. Filter by badge
  if (params.badge) {
    items = items.filter(p => p.badge && p.badge.toLowerCase() === params.badge.toLowerCase());
  }

  // 4. Sorting
  if (params.sort) {
    switch (params.sort) {
      case 'price-asc':
        items.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        items.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        items.sort((a, b) => a.name.localeCompare(b.name, 'uz'));
        break;
      case 'newest':
      default:
        // By default keeps order or prioritizes "Yangi"
        items.sort((a, b) => (b.badge === 'Yangi' ? 1 : 0) - (a.badge === 'Yangi' ? 1 : 0));
        break;
    }
  }

  const total = items.length;

  // 5. Pagination
  if (typeof params.offset === 'number' && typeof params.limit === 'number') {
    items = items.slice(params.offset, params.offset + params.limit);
  } else if (typeof params.limit === 'number') {
    items = items.slice(0, params.limit);
  }

  return { products: items, total };
}

/**
 * Get single product by slug
 * @param {string} slug
 * @returns {Promise<Object|null>}
 */
export async function getProductBySlug(slug) {
  if (!slug) return null;
  const data = await loadData();
  const product = data.products.find(p => p.slug === slug);
  return product || null;
}

/**
 * Get related products within the same category
 * @param {string} currentProductId
 * @param {string} category
 * @param {number} limit
 * @returns {Promise<Array>}
 */
export async function getRelatedProducts(currentProductId, category, limit = 4) {
  const data = await loadData();
  let related = data.products.filter(p => p.category === category && p.id !== currentProductId);
  if (related.length < limit) {
    const others = data.products.filter(p => p.id !== currentProductId && !related.includes(p));
    related = related.concat(others);
  }
  return related.slice(0, limit);
}

/**
 * Generate order number in ORD-YYYYMMDD-XXXX format
 * @returns {string}
 */
function generateOrderNumber() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `ORD-${yyyy}${mm}${dd}-${rand}`;
}

/**
 * Read saved orders from localStorage
 * @returns {Array}
 */
export function getOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Orders read error:', err);
    return [];
  }
}

/**
 * Find an order by its order number (e.g. ORD-20261125-4821)
 * @param {string} orderNumber
 * @returns {Promise<Object|null>}
 */
export async function getOrderByNumber(orderNumber) {
  if (!orderNumber) return null;
  const orders = getOrders();
  return orders.find(o => o.number === orderNumber) || null;
}

/**
 * Create and persist a new order following ProjectContex.md Section 7 schema
 * @param {Object} payload - { customer_name, phone, email, city, address, note, payment_method, items }
 * @returns {Promise<{ ok: boolean, order?: Object, message?: string }>}
 */
export async function createOrder(payload) {
  const {
    customer_name,
    phone,
    email = null,
    city = '',
    address,
    note = '',
    payment_method = 'cod',
    items = []
  } = payload || {};

  if (!Array.isArray(items) || items.length === 0) {
    return {
      ok: false,
      message: 'Savatingiz boʻsh. Buyurtma berish uchun kamida bitta mahsulot qoʻshing.'
    };
  }

  const catalog = await loadData();
  const catalogProducts = catalog.products || [];
  const orderId = `ord-${Date.now()}`;
  const orderNumber = generateOrderNumber();

  let subtotal = 0;
  const orderItems = items.map((item, index) => {
    const productMatch = catalogProducts.find(p => p.id === item.productId || p.slug === item.slug);
    const unitPrice = productMatch ? Number(productMatch.price) : Number(item.price) || 0;
    const nameSnapshot = productMatch ? productMatch.name : String(item.name || '');
    const qty = Math.max(1, Number(item.qty) || 1);

    subtotal += unitPrice * qty;

    return {
      id: `oi-${Date.now()}-${index + 1}`,
      order_id: orderId,
      product_id: item.productId,
      variant_id: item.variantId || '',
      name_snapshot: nameSnapshot,
      size: item.size,
      color: item.color,
      unit_price: unitPrice,
      qty
    };
  });

  const threshold = Number(CONFIG.FREE_SHIPPING_THRESHOLD) || 0;
  const shipping = (threshold > 0 && subtotal >= threshold) ? 0 : (Number(CONFIG.SHIPPING_FLAT) || 0);
  const total = subtotal + shipping;

  const fullAddress = city ? `${city.trim()}, ${address.trim()}` : address.trim();

  const order = {
    id: orderId,
    number: orderNumber,
    user_id: null,
    customer_name: customer_name.trim(),
    phone: phone.trim(),
    email: email && email.trim() ? email.trim() : null,
    city: city.trim(),
    address: fullAddress,
    note: note ? note.trim() : '',
    status: 'new',
    payment_method: payment_method === 'card_on_delivery' ? 'card_on_delivery' : 'cod',
    subtotal,
    shipping,
    total,
    items: orderItems,
    created_at: new Date().toISOString()
  };

  try {
    const orders = getOrders();
    orders.unshift(order);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch (err) {
    console.error('Order save error:', err);
    return {
      ok: false,
      message: 'Buyurtmani saqlashda xatolik yuz berdi. Qayta urinib koʻring.'
    };
  }

  return { ok: true, order };
}
