/**
 * home.js — Homepage Dynamic Logic
 * Fetches and renders bestseller products from api.js
 */

import { getProducts } from '../api.js';
import { formatPrice } from '../config.js';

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
            <div style="font-family: var(--font-serif); font-size: 1.125rem; color: var(--color-ink-soft);">
              ${product.category_name}
            </div>
            ${product.badge ? `<span class="product-tile__badge">${product.badge}</span>` : ''}
          </a>
          <div class="product-tile__info">
            <div class="product-tile__header">
              <h3 class="product-tile__name">
                <a href="product.html?slug=${product.slug}">${product.name}</a>
              </h3>
              <span class="product-tile__price">${formatPrice(product.price)}</span>
            </div>
            ${colorsHTML ? `<div class="product-tile__colors">${colorsHTML}</div>` : ''}
          </div>
        </article>
      `;
    }).join('');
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
