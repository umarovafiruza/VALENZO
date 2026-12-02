/**
 * wishlist.js — Customer Wishlist State Management (localStorage)
 * Stores saved product IDs and emits 'wishlist:changed' events.
 */

const WISHLIST_STORAGE_KEY = 'valenzo_wishlist_v1';

export function getWishlistIds() {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWishlistIds(ids) {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(ids));
  } catch (err) {
    console.error('Wishlist write error:', err);
  }
  document.dispatchEvent(
    new CustomEvent('wishlist:changed', {
      bubbles: true,
      detail: { ids, count: ids.length }
    })
  );
}

export function hasWishlistItem(productId) {
  return getWishlistIds().includes(productId);
}

export function toggleWishlistItem(productId) {
  if (!productId) return false;
  const ids = getWishlistIds();
  const exists = ids.includes(productId);
  const next = exists ? ids.filter(id => id !== productId) : [productId, ...ids];
  saveWishlistIds(next);
  return !exists;
}

export function removeWishlistItem(productId) {
  const next = getWishlistIds().filter(id => id !== productId);
  saveWishlistIds(next);
}

export function clearWishlist() {
  saveWishlistIds([]);
}

export function getWishlistCount() {
  return getWishlistIds().length;
}
