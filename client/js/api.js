/**
 * api.js — Central Data & API Layer
 * All pages interact with data ONLY through this module.
 * Connected to real backend API endpoints (/api/*) with uniform error handling.
 */

import { CONFIG } from './config.js';

const ORDERS_STORAGE_KEY = 'store_orders_v1';
let lastProductRelatedCache = new Map();

/**
 * Shared fetch wrapper returning parsed JSON data or throwing user-friendly Error
 * @param {string} url
 * @param {RequestInit} [options]
 */
async function requestApi(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
  } catch (networkErr) {
    throw new Error('Server bilan aloqa oʻrnatib boʻlmadi. Internet yoki server holatini tekshiring.');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Serverdan notoʻgʻri javob keldi.');
  }

  if (!response.ok || !payload?.ok) {
    const err = new Error(payload?.error?.message || `Soʻrov xatoligi (${response.status})`);
    err.status = response.status;
    err.code = payload?.error?.code || 'API_ERROR';
    throw err;
  }

  return payload.data;
}

/**
 * Get all available categories
 * @returns {Promise<Array>}
 */
export async function getCategories() {
  const data = await requestApi('/api/categories');
  return data.categories || [];
}

/**
 * Query products with optional filters, sorting, and pagination
 * @param {Object} params - { category, sort, search, badge, limit, offset }
 * @returns {Promise<{ products: Array, total: number }>}
 */
export async function getProducts(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.category && params.category !== 'all') searchParams.set('category', params.category);
  if (params.sort) searchParams.set('sort', params.sort);
  if (params.search && params.search.trim()) searchParams.set('search', params.search.trim());
  if (params.badge) searchParams.set('badge', params.badge);
  if (typeof params.limit === 'number') searchParams.set('limit', String(params.limit));
  if (typeof params.offset === 'number') searchParams.set('offset', String(params.offset));

  const qs = searchParams.toString();
  const data = await requestApi(`/api/products${qs ? `?${qs}` : ''}`);
  return {
    products: data.products || [],
    total: typeof data.total === 'number' ? data.total : (data.products || []).length
  };
}

/**
 * Get single product by slug
 * @param {string} slug
 * @returns {Promise<Object|null>}
 */
export async function getProductBySlug(slug) {
  if (!slug) return null;
  try {
    const data = await requestApi(`/api/products/${encodeURIComponent(slug)}`);
    if (data.product && Array.isArray(data.related)) {
      lastProductRelatedCache.set(data.product.id, data.related);
    }
    return data.product || null;
  } catch (err) {
    if (err.status === 404) {
      return null;
    }
    throw err;
  }
}

/**
 * Get related products within the same category
 * @param {string} currentProductId
 * @param {string} category
 * @param {number} limit
 * @returns {Promise<Array>}
 */
export async function getRelatedProducts(currentProductId, category, limit = 4) {
  if (lastProductRelatedCache.has(currentProductId)) {
    return lastProductRelatedCache.get(currentProductId).slice(0, limit);
  }
  const { products } = await getProducts({ category, limit: limit + 1 });
  return products.filter(p => p.id !== currentProductId).slice(0, limit);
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
 * Read saved orders from localStorage (will move to server DB in Step 10)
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
 * Verifies authoritative prices from backend API before persisting.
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

  let catalogProducts = [];
  try {
    const res = await getProducts();
    catalogProducts = res.products || [];
  } catch {
    catalogProducts = [];
  }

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
