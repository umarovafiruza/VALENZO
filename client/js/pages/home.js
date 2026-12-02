/**
 * home.js — Homepage Dynamic Logic
 * Fetches and renders bestseller products from api.js
 */

import { getProducts } from '../api.js';
import { formatPrice } from '../config.js';
import { hasWishlistItem, toggleWishlistItem } from '../wishlist.js';

async function loadBestsellers() {
  const container = document.getElementById('bestsellers-grid');
  if (!container) return;

  try {
    const { products } = await getProducts({ badge: 'Bestseller', limit: 4 });
    const items = products.length >= 4 
      ? products 
      : (await getProducts({ limit: 4 })).products;

    container.innerHTML = items.map(product => {
      // Collect unique colors
      const colorMap = new Map();
      (product.variants || []).forEach(v => {
        if (!colorMap.has(v.color_name)) {
          colorMap.set(v.color_name, v.color_hex);
        }
      });

      let colorsHTML = '';
      colorMap.forEach((hex, name) => {
        colorsHTML += `<span class="color-dot" style="color: ${hex};" title="${name}"></span>`;
      });

      return `
        <article class="product-tile">
          <a href="product.html?slug=${product.slug}" class="product-tile__image-wrapper" aria-label="${product.name}">
            ${product.images?.[0]
              ? `<img src="${product.images[0]}" alt="${product.name}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;">`
              : `<div style="font-family: var(--font-serif); font-size: 1.125rem; color: var(--color-ink-soft);">${product.category_name}</div>`}
            ${product.badge ? `<span class="product-tile__badge">${product.badge}</span>` : ''}
          </a>
          <div class="product-tile__info">
            <div class="product-tile__header">
              <h3 class="product-tile__name">
                <a href="product.html?slug=${product.slug}">${product.name}</a>
              </h3>
              <span class="product-tile__price">${formatPrice(product.price)}</span>
            </div>
            <div class="product-tile__footer">
              ${colorsHTML ? `<div class="product-tile__colors">${colorsHTML}</div>` : '<span></span>'}
              <button type="button" class="product-tile__save ${hasWishlistItem(product.id) ? 'is-saved' : ''}" data-wishlist-id="${product.id}">
                ${hasWishlistItem(product.id) ? 'Saqlangan' : 'Saqlash'}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('[data-wishlist-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = toggleWishlistItem(btn.dataset.wishlistId);
        btn.classList.toggle('is-saved', saved);
        btn.textContent = saved ? 'Saqlangan' : 'Saqlash';
      });
    });
  } catch (err) {
    console.error('Failed to load bestsellers on homepage:', err);
    container.innerHTML = `
      <p style="grid-column: 1 / -1; color: var(--color-error);">
        Mahsulotlarni yuklab boʻlmadi. Sahifani yangilab koʻring.
      </p>
    `;
  }
}

// Initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadBestsellers);
} else {
  loadBestsellers();
}
