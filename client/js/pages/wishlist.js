/**
 * wishlist.js — Wishlist Page Controller
 */

import { getProducts } from '../api.js';
import { formatPrice } from '../config.js';
import { getWishlistIds, removeWishlistItem, clearWishlist } from '../wishlist.js';

const gridEl = document.getElementById('wishlist-grid');
const emptyEl = document.getElementById('wishlist-empty');
const countEl = document.getElementById('wishlist-count');
const clearBtn = document.getElementById('wishlist-clear-btn');

async function renderWishlist() {
  const ids = getWishlistIds();

  if (ids.length === 0) {
    countEl.textContent = '0 ta mahsulot';
    clearBtn.hidden = true;
    gridEl.style.display = 'none';
    gridEl.innerHTML = '';
    emptyEl.style.display = 'flex';
    return;
  }

  const { products } = await getProducts();
  const savedProducts = ids
    .map(id => products.find(p => p.id === id))
    .filter(Boolean);

  if (savedProducts.length === 0) {
    countEl.textContent = '0 ta mahsulot';
    clearBtn.hidden = true;
    gridEl.style.display = 'none';
    emptyEl.style.display = 'flex';
    return;
  }

  countEl.textContent = `${savedProducts.length} ta mahsulot`;
  clearBtn.hidden = false;
  emptyEl.style.display = 'none';
  gridEl.style.display = 'grid';

  gridEl.innerHTML = savedProducts.map(product => `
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
          <a href="product.html?slug=${product.slug}" class="text-link" style="font-size: 0.625rem;">Tanlash →</a>
          <button type="button" class="product-tile__save is-saved" data-remove-id="${product.id}">
            Olib tashlash
          </button>
        </div>
      </div>
    </article>
  `).join('');

  gridEl.querySelectorAll('[data-remove-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      removeWishlistItem(btn.dataset.removeId);
      renderWishlist();
    });
  });
}

if (clearBtn) {
  clearBtn.addEventListener('click', () => {
    clearWishlist();
    renderWishlist();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', renderWishlist);
} else {
  renderWishlist();
}
