/**
 * api.js — Central Data & API Layer
 * All pages interact with data ONLY through this module.
 * Connected to real backend API endpoints (/api/*) with uniform error handling.
 */

import { CONFIG } from './config.js';

const LAST_ORDER_SESSION_KEY = 'valenzo_last_order_v1';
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
      credentials: 'same-origin',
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
 * Find an order by its order number (from sessionStorage for guest checkout or server API for logged-in user)
 * @param {string} orderNumber
 * @returns {Promise<Object|null>}
 */
export async function getOrderByNumber(orderNumber) {
  if (!orderNumber) return null;

  try {
    const raw = sessionStorage.getItem(LAST_ORDER_SESSION_KEY);
    if (raw) {
      const cached = JSON.parse(raw);
      if (cached && cached.number === orderNumber) {
        return cached;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const data = await requestApi(`/api/orders/${encodeURIComponent(orderNumber)}`);
    return data.order || null;
  } catch {
    return null;
  }
}

/**
 * Create and persist a new order on the server.
 * Server recalculates prices and verifies stock atomically.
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

  try {
    const data = await requestApi('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: customer_name.trim(),
        phone: phone.trim(),
        email: email && email.trim() ? email.trim() : null,
        city: city ? city.trim() : '',
        address: address.trim(),
        note: note ? note.trim() : '',
        payment_method: payment_method === 'card_on_delivery' ? 'card_on_delivery' : 'cod',
        items: items.map(item => ({
          productId: item.productId,
          variantId: item.variantId || '',
          size: item.size || '',
          color: item.color || '',
          qty: Math.max(1, Number(item.qty) || 1)
        }))
      })
    });

    const order = data.order;
    try {
      sessionStorage.setItem(LAST_ORDER_SESSION_KEY, JSON.stringify(order));
    } catch {
      // Ignore storage write errors
    }

    return { ok: true, order };
  } catch (err) {
    return {
      ok: false,
      message: err.message || 'Buyurtmani yuborishda xatolik yuz berdi.'
    };
  }
}

/**
 * Get authenticated user's order history
 * @returns {Promise<Array>}
 */
export async function getMyOrders() {
  const data = await requestApi('/api/orders/mine');
  return data.orders || [];
}

/**
 * Get single authenticated user's order by id or number
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export async function getMyOrderById(id) {
  if (!id) return null;
  const data = await requestApi(`/api/orders/${encodeURIComponent(id)}`);
  return data.order || null;
}

/* ==========================================================================
   Authentication & Account API
   ========================================================================== */

/**
 * Register a new customer account
 * @param {{ name: string, email: string, phone?: string, password: string }} payload
 * @returns {Promise<Object>}
 */
export async function registerUser(payload) {
  const data = await requestApi('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return data.user;
}

/**
 * Login with email and password (sets httpOnly cookie)
 * @param {{ email: string, password: string }} payload
 * @returns {Promise<Object>}
 */
export async function loginUser(payload) {
  const data = await requestApi('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return data.user;
}

/**
 * Logout current user and clear session cookie
 * @returns {Promise<void>}
 */
export async function logoutUser() {
  await requestApi('/api/auth/logout', { method: 'POST' });
}

/**
 * Get current authenticated user or null
 * @returns {Promise<Object|null>}
 */
export async function getCurrentUser() {
  try {
    const data = await requestApi('/api/auth/me');
    return data.user || null;
  } catch {
    return null;
  }
}

/**
 * Get authenticated user's profile and saved addresses
 * @returns {Promise<{ user: Object, addresses: Array }>}
 */
export async function getAccountProfile() {
  return requestApi('/api/account/profile');
}

/**
 * Update authenticated user's profile
 * @param {{ name: string, phone?: string }} payload
 * @returns {Promise<Object>}
 */
export async function updateAccountProfile(payload) {
  const data = await requestApi('/api/account/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return data.user;
}

/**
 * Change authenticated user's password
 * @param {{ current_password: string, new_password: string }} payload
 * @returns {Promise<Object>}
 */
export async function changeAccountPassword(payload) {
  return requestApi('/api/account/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

/**
 * Add a new saved address
 * @param {{ label?: string, city: string, street: string, details?: string, phone?: string }} payload
 * @returns {Promise<Object>}
 */
export async function createAddress(payload) {
  const data = await requestApi('/api/account/addresses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return data.address;
}

/**
 * Delete a saved address by ID
 * @param {number} id
 * @returns {Promise<void>}
 */
export async function deleteAddress(id) {
  await requestApi(`/api/account/addresses/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}
