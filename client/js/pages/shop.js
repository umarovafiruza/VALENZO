/**
 * shop.js — Catalog Page Logic
 * Handles filtering, sorting, state syncing via URL params, and rendering product tiles.
 */

import { getProducts, getCategories } from '../api.js';
import { formatPrice } from '../config.js';
import { hasWishlistItem, toggleWishlistItem } from '../wishlist.js';

let currentParams = {
  category: 'all',
  sort: 'newest',
  search: '',
  size: 'all',
  maxPrice: 0
};

const elements = {
  grid: document.getElementById('products-grid'),
  emptyState: document.getElementById('empty-state'),
  count: document.getElementById('results-count'),
  title: document.getElementById('catalog-title'),
  desc: document.getElementById('catalog-desc'),
  sizeSelect: document.getElementById('filter-size'),
  priceSelect: document.getElementById('filter-price'),
  sortSelect: document.getElementById('sort-by'),
  resetBtn: document.getElementById('reset-filters-btn')
};

/**
 * Read query parameters from window.location
 */
function readURLParams() {
  const urlParams = new URLSearchParams(window.location.search);
  currentParams.category = urlParams.get('category') || 'all';
  currentParams.sort = urlParams.get('sort') || 'newest';
  currentParams.search = urlParams.get('search') || '';
  currentParams.size = urlParams.get('size') || 'all';
  currentParams.maxPrice = Number(urlParams.get('maxPrice')) || 0;
}

/**
 * Update URL query parameters without reloading
 */
function updateURL() {
  const params = new URLSearchParams();
  if (currentParams.category && currentParams.category !== 'all') {
    params.set('category', currentParams.category);
  }
  if (currentParams.sort && currentParams.sort !== 'newest') {
    params.set('sort', currentParams.sort);
  }
  if (currentParams.search) {
    params.set('search', currentParams.search);
  }
  if (currentParams.size && currentParams.size !== 'all') {
    params.set('size', currentParams.size);
  }
  if (currentParams.maxPrice > 0) {
    params.set('maxPrice', String(currentParams.maxPrice));
  }

  const query = params.toString() ? `?${params.toString()}` : window.location.pathname;
  window.history.pushState({}, '', query);
}

/**
 * Sync UI controls with current params
 */
function syncControls() {
  // Highlight matching link in top header nav
  document.querySelectorAll('.site-nav__link').forEach(link => {
    const href = link.getAttribute('href') || '';
    const linkParams = new URLSearchParams(href.split('?')[1] || '');
    const linkCat = linkParams.get('category') || 'all';
    link.classList.toggle('active', linkCat === currentParams.category);
  });

  // Sort select
  if (elements.sortSelect) {
    elements.sortSelect.value = currentParams.sort;
  }
}

/**
 * Render category header texts
 */
async function updateCategoryHeader() {
  if (currentParams.category === 'all') {
    elements.title.textContent = 'Barcha mahsulotlar';
    elements.desc.textContent = 'Zamonaviy klassik garderob uchun tabiiy matolardan tikilgan puxta liboslar toʻplami.';
    return;
  }

  const categories = await getCategories();
  const currentCat = categories.find(c => c.slug === currentParams.category || c.id === currentParams.category);

  if (currentCat) {
    elements.title.textContent = currentCat.name;
    elements.desc.textContent = currentCat.description;
  } else {
    elements.title.textContent = 'Katalog';
    elements.desc.textContent = 'Tanlangan boʻlimdagi kiyimlar roʻyxati.';
  }
}

/**
 * Render product tile HTML
 */
function createProductTileHTML(product) {
  // Collect unique colors from variants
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

  const badgeHTML = product.badge 
    ? `<span class="product-tile__badge">${product.badge}</span>` 
    : '';

  return `
    <article class="product-tile">
      <a href="product.html?slug=${product.slug}" class="product-tile__image-wrapper" aria-label="${product.name}">
        ${product.images?.[0]
          ? `<img src="${product.images[0]}" alt="${product.name}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;">`
          : `<div style="font-family: var(--font-serif); font-size: 1.125rem; color: var(--color-ink-soft);">${product.category_name}</div>`}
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
}

/**
 * Load and render products
 */
async function loadAndRenderProducts() {
  // Show skeletons
  elements.grid.innerHTML = `
    <div class="skeleton-tile"><div class="skeleton-box skeleton-box--media"></div><div class="skeleton-box skeleton-box--title"></div><div class="skeleton-box skeleton-box--price"></div></div>
    <div class="skeleton-tile"><div class="skeleton-box skeleton-box--media"></div><div class="skeleton-box skeleton-box--title"></div><div class="skeleton-box skeleton-box--price"></div></div>
    <div class="skeleton-tile"><div class="skeleton-box skeleton-box--media"></div><div class="skeleton-box skeleton-box--title"></div><div class="skeleton-box skeleton-box--price"></div></div>
    <div class="skeleton-tile"><div class="skeleton-box skeleton-box--media"></div><div class="skeleton-box skeleton-box--title"></div><div class="skeleton-box skeleton-box--price"></div></div>
  `;
  elements.emptyState.style.display = 'none';
  elements.grid.style.display = 'grid';

  try {
    const { products, total } = await getProducts({
      category: currentParams.category,
      sort: currentParams.sort,
      search: currentParams.search,
      size: currentParams.size,
      maxPrice: currentParams.maxPrice
    });

    elements.count.textContent = `${total} ta mahsulot`;
    await updateCategoryHeader();

    if (products.length === 0) {
      elements.grid.style.display = 'none';
      elements.emptyState.style.display = 'flex';
      return;
    }

    elements.grid.innerHTML = products.map(createProductTileHTML).join('');
    elements.grid.querySelectorAll('[data-wishlist-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = toggleWishlistItem(btn.dataset.wishlistId);
        btn.classList.toggle('is-saved', saved);
        btn.textContent = saved ? 'Saqlangan' : 'Saqlash';
      });
    });
  } catch (err) {
    elements.count.textContent = 'Xatolik';
    elements.grid.style.display = 'none';
    elements.emptyState.style.display = 'flex';
    const titleEl = elements.emptyState.querySelector('.shop-empty__title');
    const descEl = elements.emptyState.querySelector('.shop-empty__desc');
    if (titleEl) titleEl.textContent = 'Maʼlumotlarni yuklab boʻlmadi';
    if (descEl) descEl.textContent = err.message || 'Server bilan bogʻlanishda xatolik yuz berdi.';
  }
}

/**
 * Attach event listeners
 */
function initEvents() {
  if (elements.sizeSelect) {
    elements.sizeSelect.value = currentParams.size;
    elements.sizeSelect.addEventListener('change', (e) => {
      currentParams.size = e.target.value;
      updateURL();
      loadAndRenderProducts();
    });
  }

  if (elements.priceSelect) {
    elements.priceSelect.value = String(currentParams.maxPrice || 0);
    elements.priceSelect.addEventListener('change', (e) => {
      currentParams.maxPrice = Number(e.target.value) || 0;
      updateURL();
      loadAndRenderProducts();
    });
  }

  // Sort select change
  elements.sortSelect.addEventListener('change', (e) => {
    currentParams.sort = e.target.value;
    updateURL();
    loadAndRenderProducts();
  });

  // Reset filters button
  if (elements.resetBtn) {
    elements.resetBtn.addEventListener('click', () => {
      currentParams.category = 'all';
      currentParams.sort = 'newest';
      currentParams.search = '';
      currentParams.size = 'all';
      currentParams.maxPrice = 0;
      if (elements.sizeSelect) elements.sizeSelect.value = 'all';
      if (elements.priceSelect) elements.priceSelect.value = '0';
      syncControls();
      updateURL();
      loadAndRenderProducts();
    });
  }

  // Handle browser back/forward buttons
  window.addEventListener('popstate', () => {
    readURLParams();
    syncControls();
    loadAndRenderProducts();
  });
}

// Initialise
readURLParams();
syncControls();
initEvents();
loadAndRenderProducts();
