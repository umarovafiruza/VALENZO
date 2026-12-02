/**
 * api.js — Static Frontend Data Layer (No Backend Required)
 * Reads catalog data from /data/products.json and persists orders,
 * customer accounts, and addresses in browser localStorage.
 */

import { CONFIG } from './config.js';

const ORDERS_STORAGE_KEY = 'valenzo_orders_v1';
const USERS_STORAGE_KEY = 'valenzo_users_v1';
const SESSION_STORAGE_KEY = 'valenzo_session_user_v1';
const ADDRESSES_STORAGE_KEY = 'valenzo_addresses_v1';

let catalogCache = null;

async function loadCatalog() {
  if (catalogCache) return catalogCache;
  const res = await fetch('/data/products.json');
  if (!res.ok) {
    throw new Error('Mahsulotlar maʼlumotini yuklab boʻlmadi.');
  }
  const data = await res.json();
  catalogCache = {
    categories: Array.isArray(data.categories) ? data.categories : [],
    products: Array.isArray(data.products) ? data.products : []
  };
  return catalogCache;
}

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Storage write error:', err);
  }
}

/* ==========================================================================
   Catalog API (from /data/products.json)
   ========================================================================== */

export async function getCategories() {
  const { categories } = await loadCatalog();
  return categories;
}

export async function getProducts(params = {}) {
  const { products } = await loadCatalog();
  let list = [...products];

  if (params.category && params.category !== 'all') {
    list = list.filter(p => p.category === params.category);
  }

  if (params.badge) {
    list = list.filter(p => (p.badge || '').toLowerCase() === String(params.badge).toLowerCase());
  }

  if (params.size && params.size !== 'all') {
    const targetSize = String(params.size).trim().toLowerCase();
    list = list.filter(p =>
      (p.variants || []).some(v => String(v.size || '').toLowerCase() === targetSize && Number(v.stock) > 0)
    );
  }

  if (params.maxPrice && Number(params.maxPrice) > 0) {
    const cap = Number(params.maxPrice);
    list = list.filter(p => Number(p.price) <= cap);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    list = list.filter(p =>
      (p.name || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.category_name || '').toLowerCase().includes(q)
    );
  }

  if (params.sort === 'price-asc') {
    list.sort((a, b) => Number(a.price) - Number(b.price));
  } else if (params.sort === 'price-desc') {
    list.sort((a, b) => Number(b.price) - Number(a.price));
  }

  const total = list.length;
  const offset = typeof params.offset === 'number' ? Math.max(0, params.offset) : 0;
  const limit = typeof params.limit === 'number' ? Math.max(1, params.limit) : list.length;

  return {
    products: list.slice(offset, offset + limit),
    total
  };
}

export async function getProductBySlug(slug) {
  if (!slug) return null;
  const { products } = await loadCatalog();
  return products.find(p => p.slug === slug) || null;
}

export async function getRelatedProducts(currentProductId, category, limit = 4) {
  const { products } = await loadCatalog();
  return products
    .filter(p => p.id !== currentProductId && (!category || p.category === category))
    .slice(0, limit);
}

/* ==========================================================================
   Orders API (localStorage)
   ========================================================================== */

function generateOrderNumber() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `ORD-${yyyy}${mm}${dd}-${rand}`;
}

export async function getOrderByNumber(orderNumber) {
  if (!orderNumber) return null;
  const orders = readJsonStorage(ORDERS_STORAGE_KEY, []);
  return orders.find(o => o.number === orderNumber) || null;
}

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

  const { products } = await loadCatalog();
  const currentUser = await getCurrentUser();
  const orderId = `ord-${Date.now()}`;
  const orderNumber = generateOrderNumber();

  let subtotal = 0;
  const orderItems = items.map((item, idx) => {
    const prod = products.find(p => p.id === item.productId || p.slug === item.slug);
    const unitPrice = prod ? Number(prod.price) : Number(item.price) || 0;
    const nameSnapshot = prod ? prod.name : String(item.name || '');
    const qty = Math.max(1, Number(item.qty) || 1);
    subtotal += unitPrice * qty;

    return {
      id: `oi-${Date.now()}-${idx + 1}`,
      order_id: orderId,
      product_id: item.productId,
      variant_id: item.variantId || '',
      name_snapshot: nameSnapshot,
      size: item.size || '',
      color: item.color || '',
      unit_price: unitPrice,
      qty
    };
  });

  const threshold = Number(CONFIG.FREE_SHIPPING_THRESHOLD) || 0;
  let discount = 0;
  let promoCode = '';
  try {
    promoCode = (localStorage.getItem('valenzo_promo_v1') || '').trim().toUpperCase();
  } catch {}
  if (promoCode === 'VALENZO10') {
    discount = Math.round(subtotal * 0.1);
  }
  const shipping = (promoCode === 'VALENZO2026' || (threshold > 0 && subtotal >= threshold))
    ? 0
    : (Number(CONFIG.SHIPPING_FLAT) || 0);
  const total = Math.max(0, subtotal - discount) + shipping;
  const fullAddress = city ? `${city.trim()}, ${address.trim()}` : address.trim();

  const order = {
    id: orderId,
    number: orderNumber,
    user_id: currentUser ? currentUser.id : null,
    customer_name: customer_name.trim(),
    phone: phone.trim(),
    email: email && email.trim() ? email.trim() : null,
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

  const orders = readJsonStorage(ORDERS_STORAGE_KEY, []);
  orders.unshift(order);
  writeJsonStorage(ORDERS_STORAGE_KEY, orders);

  // Non-blocking notification to Vercel Serverless Function (/api/notify-order)
  fetch('/api/notify-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order)
  }).catch(() => {});

  return { ok: true, order };
}

export async function getMyOrders() {
  const user = await getCurrentUser();
  if (!user) return [];
  const orders = readJsonStorage(ORDERS_STORAGE_KEY, []);
  return orders.filter(o => o.user_id === user.id);
}

export async function getMyOrderById(id) {
  const user = await getCurrentUser();
  if (!user || !id) return null;
  const orders = readJsonStorage(ORDERS_STORAGE_KEY, []);
  return orders.find(o => (o.id === id || o.number === id) && o.user_id === user.id) || null;
}

/* ==========================================================================
   Authentication & Account API (localStorage)
   ========================================================================== */

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    role: u.role || 'customer',
    created_at: u.created_at
  };
}

export async function registerUser({ name, email, phone = '', password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const users = readJsonStorage(USERS_STORAGE_KEY, []);
  if (users.some(u => u.email === cleanEmail)) {
    throw new Error('Bu email manzili bilan hisob allaqachon mavjud.');
  }

  const newUser = {
    id: Date.now(),
    name: String(name || '').trim(),
    email: cleanEmail,
    phone: String(phone || '').trim(),
    password: String(password || ''),
    role: 'customer',
    created_at: new Date().toISOString()
  };

  users.push(newUser);
  writeJsonStorage(USERS_STORAGE_KEY, users);
  writeJsonStorage(SESSION_STORAGE_KEY, newUser.id);
  return sanitizeUser(newUser);
}

export async function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const users = readJsonStorage(USERS_STORAGE_KEY, []);
  const found = users.find(u => u.email === cleanEmail && u.password === String(password || ''));
  if (!found) {
    throw new Error('Email yoki parol notoʻgʻri.');
  }
  writeJsonStorage(SESSION_STORAGE_KEY, found.id);
  return sanitizeUser(found);
}

export async function logoutUser() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

export async function getCurrentUser() {
  const sessionId = readJsonStorage(SESSION_STORAGE_KEY, null);
  if (!sessionId) return null;
  const users = readJsonStorage(USERS_STORAGE_KEY, []);
  const found = users.find(u => u.id === sessionId);
  return sanitizeUser(found);
}

export async function getAccountProfile() {
  const user = await getCurrentUser();
  if (!user) {
    const err = new Error('Davom etish uchun tizimga kiring.');
    err.status = 401;
    throw err;
  }
  const allAddresses = readJsonStorage(ADDRESSES_STORAGE_KEY, []);
  const addresses = allAddresses.filter(a => a.user_id === user.id);
  return { user, addresses };
}

export async function updateAccountProfile({ name, phone = '' }) {
  const current = await getCurrentUser();
  if (!current) throw new Error('Tizimga kiring.');
  const users = readJsonStorage(USERS_STORAGE_KEY, []);
  const idx = users.findIndex(u => u.id === current.id);
  if (idx === -1) throw new Error('Foydalanuvchi topilmadi.');

  users[idx].name = String(name || '').trim();
  users[idx].phone = String(phone || '').trim();
  writeJsonStorage(USERS_STORAGE_KEY, users);
  return sanitizeUser(users[idx]);
}

export async function changeAccountPassword({ current_password, new_password }) {
  const current = await getCurrentUser();
  if (!current) throw new Error('Tizimga kiring.');
  const users = readJsonStorage(USERS_STORAGE_KEY, []);
  const idx = users.findIndex(u => u.id === current.id);
  if (idx === -1) throw new Error('Foydalanuvchi topilmadi.');

  if (users[idx].password !== current_password) {
    throw new Error('Joriy parol notoʻgʻri.');
  }
  users[idx].password = new_password;
  writeJsonStorage(USERS_STORAGE_KEY, users);
  return { message: 'Parol muvaffaqiyatli yangilandi.' };
}

export async function createAddress({ label = 'Uy', city, street, details = '', phone = '' }) {
  const current = await getCurrentUser();
  if (!current) throw new Error('Tizimga kiring.');
  const allAddresses = readJsonStorage(ADDRESSES_STORAGE_KEY, []);
  const addr = {
    id: Date.now(),
    user_id: current.id,
    label: label || 'Uy',
    city: String(city || '').trim(),
    street: String(street || '').trim(),
    details: String(details || '').trim(),
    phone: String(phone || '').trim()
  };
  allAddresses.unshift(addr);
  writeJsonStorage(ADDRESSES_STORAGE_KEY, allAddresses);
  return addr;
}

export async function deleteAddress(id) {
  const current = await getCurrentUser();
  if (!current) throw new Error('Tizimga kiring.');
  const allAddresses = readJsonStorage(ADDRESSES_STORAGE_KEY, []);
  const filtered = allAddresses.filter(a => !(a.id === Number(id) && a.user_id === current.id));
  writeJsonStorage(ADDRESSES_STORAGE_KEY, filtered);
}
