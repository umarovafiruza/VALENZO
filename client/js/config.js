/**
 * config.js — Central project configuration
 * All dynamic parameters (brand name, currency, shipping rules, paths) are managed here.
 */

export const CONFIG = {
  // Brand name placeholder (can be changed in one place)
  BRAND: '{{BRAND}}',
  
  // Tagline
  TAGLINE: 'Sokin dunyo uchun zamonaviy klassika',

  // Currency configuration
  CURRENCY: {
    CODE: 'UZS',
    SYMBOL: 'soʻm',
    LOCALE: 'uz-UZ'
  },

  // Flat shipping fee for V1 (in UZS)
  SHIPPING_FLAT: 30000,

  // Free shipping threshold (0 = disabled)
  FREE_SHIPPING_THRESHOLD: 1000000,

  // Standard paths
  PATHS: {
    HOME: '/',
    SHOP: '/shop.html',
    PRODUCT: '/product.html',
    CART: '/cart.html',
    CHECKOUT: '/checkout.html',
    STYLEGUIDE: '/styleguide.html'
  }
};

/**
 * Format numeric amount to display currency format (e.g. 1 290 000 soʻm)
 * @param {number} amount
 * @returns {string}
 */
export function formatPrice(amount) {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return `0 ${CONFIG.CURRENCY.SYMBOL}`;
  }
  const formatted = new Intl.NumberFormat('uz-UZ').format(amount);
  return `${formatted.replace(/,/g, ' ')} ${CONFIG.CURRENCY.SYMBOL}`;
}
