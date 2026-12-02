/**
 * config.js — Central project configuration
 * All dynamic parameters (brand name, contact info, currency, shipping rules, paths) are managed here.
 */

export const CONFIG = {
  // Brand name
  BRAND: 'VALENZO',

  // Tagline
  TAGLINE: 'Sokin dunyo uchun zamonaviy klassika',

  // Contact & Social channels
  CONTACT: {
    PHONE: '+998 90 331 02 39',
    PHONE_HREF: 'tel:+998903310239',
    TELEGRAM_HANDLE: '@ergashaliyev24',
    TELEGRAM_URL: 'https://t.me/ergashaliyev24',
    INSTAGRAM_HANDLE: '@wesdnx',
    INSTAGRAM_URL: 'https://instagram.com/wesdnx',
    ADDRESS: 'Toshkent shahri, Oʻzbekiston',
    HOURS: 'Har kuni, 10:00 – 21:00'
  },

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
    HOME: '/index.html',
    SHOP: '/shop.html',
    PRODUCT: '/product.html',
    CART: '/cart.html',
    WISHLIST: '/wishlist.html',
    CHECKOUT: '/checkout.html',
    LOGIN: '/login.html',
    REGISTER: '/register.html',
    ACCOUNT: '/account/index.html',
    STYLEGUIDE: '/styleguide.html',
    ABOUT: '/pages/about.html',
    CONTACT: '/pages/contact.html',
    SHIPPING: '/pages/shipping.html',
    SIZE_GUIDE: '/pages/size-guide.html',
    JOURNAL: '/pages/journal.html',
    PRIVACY: '/pages/privacy.html',
    TERMS: '/pages/terms.html'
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
