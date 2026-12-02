/**
 * cart.js — Shopping Cart State Management
 * Stores cart items in localStorage, enforces stock limits, and emits 'cart:changed' events.
 */

import { CONFIG, formatPrice } from './config.js';

const STORAGE_KEY = 'store_cart_v1';
const PROMO_STORAGE_KEY = 'valenzo_promo_v1';

const PROMO_CODES = {
  VALENZO10: { type: 'percent', value: 10, label: 'VALENZO10 (-10%)' },
  VALENZO2026: { type: 'free_shipping', value: 0, label: 'VALENZO2026 (Bepul yetkazish)' }
};

export function getPromoCode() {
  try {
    const code = (localStorage.getItem(PROMO_STORAGE_KEY) || '').trim().toUpperCase();
    return PROMO_CODES[code] ? { code, ...PROMO_CODES[code] } : null;
  } catch {
    return null;
  }
}

export function applyPromoCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!PROMO_CODES[code]) {
    return { ok: false, message: 'Promokod notoʻgʻri yoki muddati tugagan.' };
  }
  try {
    localStorage.setItem(PROMO_STORAGE_KEY, code);
  } catch {}
  emitCartChanged();
  return { ok: true, promo: { code, ...PROMO_CODES[code] } };
}

export function removePromoCode() {
  try {
    localStorage.removeItem(PROMO_STORAGE_KEY);
  } catch {}
  emitCartChanged();
}

export { formatPrice };

/**
 * Generate a unique line key for a product variant
 * @param {string} productId
 * @param {string} size
 * @param {string} color
 * @returns {string}
 */
export function getItemKey(productId, size, color) {
  return `${productId}__${size}__${color}`;
}

/**
 * Safely read cart items from localStorage
 * @returns {Array}
 */
export function getItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Cart read error:', err);
    return [];
  }
}

/**
 * Persist items to localStorage and notify listeners
 * @param {Array} items
 */
function saveItems(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error('Cart write error:', err);
  }
  emitCartChanged(items);
}

/**
 * Emit 'cart:changed' custom event so header, drawer, and pages stay in sync
 * @param {Array} [items]
 */
function emitCartChanged(items = getItems()) {
  const totals = calculateTotals(items);
  document.dispatchEvent(
    new CustomEvent('cart:changed', {
      bubbles: true,
      detail: { items, totals }
    })
  );
}

/**
 * Calculate item count, subtotal, shipping, and grand total
 * @param {Array} items
 * @returns {{ itemCount: number, subtotal: number, shipping: number, total: number, freeShippingRemaining: number }}
 */
function calculateTotals(items) {
  let itemCount = 0;
  let subtotal = 0;

  items.forEach(item => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const price = Math.max(0, Number(item.price) || 0);
    itemCount += qty;
    subtotal += price * qty;
  });

  let shipping = 0;
  let freeShippingRemaining = 0;
  let discount = 0;
  const promo = getPromoCode();

  if (subtotal > 0) {
    if (promo?.type === 'percent') {
      discount = Math.round((subtotal * promo.value) / 100);
    }

    const threshold = Number(CONFIG.FREE_SHIPPING_THRESHOLD) || 0;
    if (promo?.type === 'free_shipping' || (threshold > 0 && subtotal >= threshold)) {
      shipping = 0;
    } else {
      shipping = Number(CONFIG.SHIPPING_FLAT) || 0;
      if (threshold > 0) {
        freeShippingRemaining = threshold - subtotal;
      }
    }
  }

  return {
    itemCount,
    subtotal,
    discount,
    promo,
    shipping,
    total: Math.max(0, subtotal - discount) + shipping,
    freeShippingRemaining
  };
}

/**
 * Get current cart totals
 */
export function getTotals() {
  return calculateTotals(getItems());
}

/**
 * Add an item to the cart (or increment quantity if same variant exists)
 * Enforces variant stock limit.
 * @param {Object} payload
 * @returns {{ ok: boolean, reason?: string, message?: string, item?: Object, totals?: Object }}
 */
export function addItem(payload) {
  const {
    productId,
    variantId = '',
    slug,
    name,
    categoryName = '',
    price,
    size,
    color,
    colorHex = '',
    image = '',
    stock = 0,
    qty = 1
  } = payload || {};

  if (!productId || !size || !color) {
    return {
      ok: false,
      reason: 'invalid_variant',
      message: 'Iltimos, rang va oʻlchamni tanlang.'
    };
  }

  const maxStock = Math.max(0, Number(stock) || 0);
  const addQty = Math.max(1, Number(qty) || 1);

  if (maxStock === 0) {
    return {
      ok: false,
      reason: 'out_of_stock',
      message: 'Ushbu variant hozirda zaxirada tugagan.'
    };
  }

  const items = getItems();
  const key = getItemKey(productId, size, color);
  const existingIndex = items.findIndex(i => i.key === key);

  if (existingIndex !== -1) {
    const existing = items[existingIndex];
    // Refresh stock and price metadata in case catalog changed
    existing.stock = maxStock;
    existing.price = Number(price) || existing.price;

    if (existing.qty >= maxStock) {
      return {
        ok: false,
        reason: 'stock_limit',
        maxStock,
        message: `Zaxirada jami ${maxStock} dona mavjud. Savatingizda allaqachon maksimal miqdor bor.`
      };
    }

    const nextQty = existing.qty + addQty;
    if (nextQty > maxStock) {
      existing.qty = maxStock;
      saveItems(items);
      return {
        ok: true,
        capped: true,
        maxStock,
        item: existing,
        totals: calculateTotals(items),
        message: `Zaxirada faqat ${maxStock} dona borligi sababli savatdagi miqdor ${maxStock} taga yetkazildi.`
      };
    }

    existing.qty = nextQty;
    saveItems(items);
    return {
      ok: true,
      item: existing,
      totals: calculateTotals(items)
    };
  }

  const finalQty = Math.min(addQty, maxStock);
  const newItem = {
    key,
    productId,
    variantId,
    slug,
    name,
    categoryName,
    price: Number(price) || 0,
    size,
    color,
    colorHex,
    image,
    stock: maxStock,
    qty: finalQty
  };

  items.push(newItem);
  saveItems(items);

  return {
    ok: true,
    capped: addQty > maxStock,
    item: newItem,
    totals: calculateTotals(items)
  };
}

/**
 * Update quantity of a specific cart line
 * @param {string} key
 * @param {number} qty
 * @returns {{ ok: boolean, reason?: string, removed?: boolean, message?: string, totals: Object }}
 */
export function updateQty(key, qty) {
  const nextQty = Number(qty);
  if (isNaN(nextQty) || nextQty <= 0) {
    removeItem(key);
    return {
      ok: true,
      removed: true,
      totals: getTotals()
    };
  }

  const items = getItems();
  const item = items.find(i => i.key === key);
  if (!item) {
    return {
      ok: false,
      reason: 'not_found',
      totals: calculateTotals(items)
    };
  }

  const maxStock = Math.max(1, Number(item.stock) || 1);
  if (nextQty > maxStock) {
    item.qty = maxStock;
    saveItems(items);
    return {
      ok: false,
      reason: 'stock_limit',
      maxStock,
      message: `Zaxirada faqat ${maxStock} dona mavjud.`,
      totals: calculateTotals(items)
    };
  }

  item.qty = nextQty;
  saveItems(items);
  return {
    ok: true,
    totals: calculateTotals(items)
  };
}

/**
 * Remove an item line from cart
 * @param {string} key
 */
export function removeItem(key) {
  const items = getItems().filter(i => i.key !== key);
  saveItems(items);
}

/**
 * Clear all items from cart
 */
export function clear() {
  saveItems([]);
}

// Keep multiple open tabs synchronized
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    emitCartChanged();
  }
});
