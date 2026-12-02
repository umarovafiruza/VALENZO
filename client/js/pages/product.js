/**
 * product.js — Single Product Page Logic
 * Manages product detail rendering, color and size selection, stock status, and related products.
 */

import { getProductBySlug, getRelatedProducts, getProducts, createOrder } from '../api.js';
import { CONFIG, formatPrice } from '../config.js';
import { addItem } from '../cart.js';
import { hasWishlistItem, toggleWishlistItem } from '../wishlist.js';
import { openCartDrawer } from '../ui/cart-drawer.js';

let currentProduct = null;
let selectedColorName = null;
let selectedSize = null;
let selectedVariant = null;

const elements = {
  container: document.getElementById('product-container'),
  mediaTitle: document.getElementById('product-media-title'),
  badge: document.getElementById('product-badge'),
  category: document.getElementById('product-category'),
  title: document.getElementById('product-title'),
  price: document.getElementById('product-price'),
  comparePrice: document.getElementById('product-compare-price'),
  colorContainer: document.getElementById('color-options-container'),
  selectedColorLabel: document.getElementById('selected-color-name'),
  sizeContainer: document.getElementById('size-options-container'),
  addToCartBtn: document.getElementById('add-to-cart-btn'),
  wishlistBtn: document.getElementById('wishlist-toggle-btn'),
  actionHint: document.getElementById('action-hint'),
  description: document.getElementById('product-description'),
  details: document.getElementById('product-details'),
  relatedGrid: document.getElementById('related-products-grid'),
  stickyTitle: document.getElementById('sticky-title'),
  stickyPrice: document.getElementById('sticky-price'),
  stickyBtn: document.getElementById('sticky-btn')
};

/**
 * Get slug from URL
 */
function getSlug() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('slug') || 'klassik-jun-kostyum-navy';
}

/**
 * Render product details
 */
async function loadProduct() {
  const slug = getSlug();
  try {
    currentProduct = await getProductBySlug(slug);
  } catch (err) {
    elements.container.innerHTML = `
      <div style="grid-column: 1 / -1; padding: var(--space-96) 0; text-align: center;">
        <h2 style="font-size: 2rem; margin-bottom: var(--space-16);">Maʼlumotlarni yuklab boʻlmadi</h2>
        <p style="margin: 0 auto var(--space-24);">${err.message || 'Server bilan bogʻlanishda xatolik yuz berdi.'}</p>
        <a href="shop.html" class="btn">Katalogga qaytish <span class="btn__arrow">→</span></a>
      </div>
    `;
    return;
  }

  if (!currentProduct) {
    elements.container.innerHTML = `
      <div style="grid-column: 1 / -1; padding: var(--space-96) 0; text-align: center;">
        <h2 style="font-size: 2rem; margin-bottom: var(--space-16);">Mahsulot topilmadi</h2>
        <p style="margin-bottom: var(--space-24);">Qidirilayotgan mahsulot mavjud emas yoki oʻchirilgan boʻlishi mumkin.</p>
        <a href="shop.html" class="btn">Katalogga qaytish <span class="btn__arrow">→</span></a>
      </div>
    `;
    return;
  }

  // Update page title
  document.title = `${currentProduct.name} — ${CONFIG.BRAND}`;

  // Populate basic fields
  const mainMedia = document.getElementById('product-main-media');
  if (mainMedia && currentProduct.images?.[0]) {
    elements.mediaTitle.style.display = 'none';
    let imgEl = mainMedia.querySelector('img.product-gallery__img');
    if (!imgEl) {
      imgEl = document.createElement('img');
      imgEl.className = 'product-gallery__img';
      imgEl.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      mainMedia.insertBefore(imgEl, mainMedia.firstChild);
    }
    imgEl.src = currentProduct.images[0];
    imgEl.alt = currentProduct.name;

    const lb = document.getElementById('product-lightbox');
    const lbImg = document.getElementById('product-lightbox-img');
    const lbClose = document.getElementById('product-lightbox-close');
    if (lb && lbImg) {
      mainMedia.onclick = () => {
        lbImg.src = currentProduct.images[0];
        lbImg.alt = currentProduct.name;
        lb.hidden = false;
        document.body.style.overflow = 'hidden';
      };
      const closeLb = () => {
        lb.hidden = true;
        document.body.style.overflow = '';
      };
      if (lbClose) lbClose.onclick = closeLb;
      lb.onclick = (e) => { if (e.target === lb) closeLb(); };
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !lb.hidden) closeLb();
      });
    }
  } else {
    elements.mediaTitle.textContent = currentProduct.name;
  }
  elements.category.textContent = currentProduct.category_name;
  elements.title.textContent = currentProduct.name;
  elements.price.textContent = formatPrice(currentProduct.price);
  elements.description.textContent = currentProduct.description;
  elements.details.textContent = currentProduct.details;

  // Compare price (discount)
  if (currentProduct.compare_price) {
    elements.comparePrice.textContent = formatPrice(currentProduct.compare_price);
    elements.comparePrice.style.display = 'inline-block';
  } else {
    elements.comparePrice.style.display = 'none';
  }

  // Badge
  if (currentProduct.badge) {
    elements.badge.textContent = currentProduct.badge;
    elements.badge.style.display = 'block';
  } else {
    elements.badge.style.display = 'none';
  }

  // Mobile sticky bar info
  if (elements.stickyTitle) elements.stickyTitle.textContent = currentProduct.name;
  if (elements.stickyPrice) elements.stickyPrice.textContent = formatPrice(currentProduct.price);

  // Setup options
  setupColorOptions();
  loadRelated();
  trackAndRenderRecentlyViewed();
}

/**
 * Setup color swatch options
 */
function setupColorOptions() {
  const variants = currentProduct.variants || [];
  const colorMap = new Map();

  variants.forEach(v => {
    if (!colorMap.has(v.color_name)) {
      colorMap.set(v.color_name, v.color_hex);
    }
  });

  elements.colorContainer.innerHTML = '';
  const colors = Array.from(colorMap.entries());

  if (colors.length > 0) {
    selectedColorName = colors[0][0]; // Select first by default
    elements.selectedColorLabel.textContent = selectedColorName;

    colors.forEach(([name, hex]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-option ${name === selectedColorName ? 'active' : ''}`;
      btn.style.color = hex;
      btn.setAttribute('aria-label', name);
      btn.title = name;

      btn.addEventListener('click', () => {
        selectedColorName = name;
        elements.selectedColorLabel.textContent = selectedColorName;
        elements.colorContainer.querySelectorAll('.color-option').forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = null; // Reset size on color switch
        selectedVariant = null;
        setupSizeOptions();
        updateButtonState();
      });

      elements.colorContainer.appendChild(btn);
    });
  }

  setupSizeOptions();
}

/**
 * Setup size pills based on currently selected color
 */
function setupSizeOptions() {
  const variants = currentProduct.variants || [];
  const filteredVariants = variants.filter(v => v.color_name === selectedColorName);

  elements.sizeContainer.innerHTML = '';

  filteredVariants.forEach(variant => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `size-pill ${variant.size === selectedSize ? 'active' : ''}`;
    btn.textContent = variant.size;

    if (variant.stock <= 0) {
      btn.disabled = true;
      btn.title = 'Ushbu oʻlcham tugagan';
    } else {
      btn.addEventListener('click', () => {
        selectedSize = variant.size;
        selectedVariant = variant;
        elements.sizeContainer.querySelectorAll('.size-pill').forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
        updateButtonState(variant);
      });
    }

    elements.sizeContainer.appendChild(btn);
  });

  updateButtonState();
}

/**
 * Update Add to Cart button and guidance hint
 */
function updateButtonState(activeVariant = selectedVariant) {
  if (!selectedSize || !activeVariant) {
    elements.addToCartBtn.disabled = true;
    if (elements.stickyBtn) elements.stickyBtn.disabled = true;
    elements.actionHint.textContent = 'Oʻlchamni tanlang';
    elements.actionHint.className = 'action-hint';
    return;
  }

  // Size is chosen
  elements.addToCartBtn.disabled = false;
  if (elements.stickyBtn) elements.stickyBtn.disabled = false;

  const stock = activeVariant.stock;
  elements.actionHint.textContent = `Zaxirada mavjud (${stock} dona)`;
  elements.actionHint.className = 'action-hint has-success';
}

/**
 * Handle Add to Cart action
 */
function handleAddToCart() {
  if (!currentProduct || !selectedSize || !selectedVariant) return;

  const result = addItem({
    productId: currentProduct.id,
    variantId: selectedVariant.id,
    slug: currentProduct.slug,
    name: currentProduct.name,
    categoryName: currentProduct.category_name,
    price: currentProduct.price,
    size: selectedVariant.size,
    color: selectedVariant.color_name,
    colorHex: selectedVariant.color_hex,
    image: currentProduct.images?.[0] || '',
    stock: selectedVariant.stock,
    qty: 1
  });

  if (!result.ok) {
    elements.actionHint.textContent = result.message || 'Savatga qoʻshib boʻlmadi.';
    elements.actionHint.className = 'action-hint has-error';
    return;
  }

  if (result.capped && result.message) {
    elements.actionHint.textContent = result.message;
    elements.actionHint.className = 'action-hint';
  } else {
    elements.actionHint.textContent = 'Mahsulot savatga qoʻshildi';
    elements.actionHint.className = 'action-hint has-success';
  }

  openCartDrawer();
}

/**
 * Load related products
 */
async function loadRelated() {
  if (!currentProduct) return;
  const related = await getRelatedProducts(currentProduct.id, currentProduct.category, 4);

  elements.relatedGrid.innerHTML = related.map(product => `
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
      </div>
    </article>
  `).join('');
}

// Attach event listeners
elements.addToCartBtn.addEventListener('click', handleAddToCart);
if (elements.stickyBtn) {
  elements.stickyBtn.addEventListener('click', handleAddToCart);
}

if (elements.wishlistBtn) {
  const syncWishlistBtn = () => {
    if (!currentProduct) return;
    const saved = hasWishlistItem(currentProduct.id);
    elements.wishlistBtn.textContent = saved ? 'Sevimlilarda' : 'Saqlash';
    elements.wishlistBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
  };

  elements.wishlistBtn.addEventListener('click', () => {
    if (!currentProduct) return;
    toggleWishlistItem(currentProduct.id);
    syncWishlistBtn();
  });

  // Sync after loadProduct finishes
  loadProduct().then(() => {
    syncWishlistBtn();
    initSizeRecommender();
    initQuickOrder();
  });
} else {
  // Load product data
  loadProduct().then(() => {
    initSizeRecommender();
    initQuickOrder();
  });
}

/**
 * Smart Size Recommender ("Menga qaysi oʻlcham mos?")
 */
function initSizeRecommender() {
  const toggleBtn = document.getElementById('size-helper-toggle');
  const box = document.getElementById('size-helper-box');
  const calcBtn = document.getElementById('size-helper-calc');
  const resultEl = document.getElementById('size-helper-result');
  if (!toggleBtn || !box || !calcBtn) return;

  toggleBtn.addEventListener('click', () => {
    box.hidden = !box.hidden;
  });

  calcBtn.addEventListener('click', () => {
    const h = Number(document.getElementById('sh-height').value) || 178;
    const w = Number(document.getElementById('sh-weight').value) || 76;
    const fit = document.getElementById('sh-fit').value;

    // Score combining weight & height into EU size index (0..5 => 46..56 / S..XXL)
    let score = (w - 58) / 7 + (h - 172) / 14;
    if (fit === 'relaxed') score += 0.6;
    if (fit === 'slim') score -= 0.4;
    const idx = Math.max(0, Math.min(5, Math.round(score)));

    const euSizes = ['46', '48', '50', '52', '54', '56'];
    const letterSizes = ['S', 'M', 'L', 'XL', 'XXL', 'XXL'];
    const availableSizes = (currentProduct?.variants || []).map(v => v.size);
    const isNumeric = availableSizes.some(s => /^\d{2}$/.test(s));
    const rec = isNumeric ? euSizes[idx] : (availableSizes.includes('Standart') ? 'Standart' : letterSizes[idx]);

    resultEl.textContent = `Tavsiya etilgan oʻlcham: ${rec}`;

    // Auto-select recommended size pill if in stock
    const matchingPill = Array.from(elements.sizeContainer.querySelectorAll('.size-pill:not(:disabled)'))
      .find(btn => btn.textContent.trim().toUpperCase() === rec.toUpperCase());
    if (matchingPill) {
      matchingPill.click();
    }
  });
}

function formatUzPhoneMask(raw) {
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('998')) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  let out = '+998';
  if (digits.length > 0) out += ' ' + digits.slice(0, 2);
  if (digits.length > 2) out += ' ' + digits.slice(2, 5);
  if (digits.length > 5) out += ' ' + digits.slice(5, 7);
  if (digits.length > 7) out += ' ' + digits.slice(7, 9);
  return out;
}

/**
 * 1-Click Quick Order ("1-bosishda buyurtma")
 */
function initQuickOrder() {
  const toggleBtn = document.getElementById('quick-order-toggle-btn');
  const form = document.getElementById('quick-order-form');
  const msgEl = document.getElementById('qo-msg');
  const submitBtn = document.getElementById('qo-submit-btn');
  const phoneEl = document.getElementById('qo-phone');
  if (!toggleBtn || !form) return;

  if (phoneEl) {
    phoneEl.addEventListener('focus', () => {
      if (!phoneEl.value.trim()) phoneEl.value = '+998 ';
    });
    phoneEl.addEventListener('input', () => {
      const raw = phoneEl.value;
      if (raw.replace(/\D/g, '').length <= 3 && raw.length < 4) {
        phoneEl.value = '';
        return;
      }
      phoneEl.value = formatUzPhoneMask(raw);
    });
  }

  toggleBtn.addEventListener('click', () => {
    form.hidden = !form.hidden;
    if (!form.hidden) {
      document.getElementById('qo-name')?.focus();
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentProduct) return;
    msgEl.textContent = '';

    const name = document.getElementById('qo-name').value.trim();
    const phone = document.getElementById('qo-phone').value.trim();

    if (name.length < 2) {
      msgEl.textContent = 'Iltimos, ismingizni kiriting.';
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      msgEl.textContent = 'Toʻgʻri telefon raqamini kiriting (+998 90 123 45 67).';
      return;
    }

    const variant = selectedVariant || (currentProduct.variants || []).find(v => v.stock > 0);
    if (!variant) {
      msgEl.textContent = 'Ushbu mahsulot hozircha tugagan.';
      return;
    }

    const orig = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Yuborilmoqda...';

    const res = await createOrder({
      customer_name: name,
      phone,
      city: 'Toshkent',
      address: '1-bosishda tezkor buyurtma (operator aniqlaydi)',
      note: '1-bosishda buyurtma',
      payment_method: 'cod',
      items: [{
        productId: currentProduct.id,
        variantId: variant.id,
        slug: currentProduct.slug,
        name: currentProduct.name,
        price: currentProduct.price,
        size: variant.size,
        color: variant.color_name,
        qty: 1
      }]
    });

    if (!res.ok || !res.order) {
      msgEl.textContent = res.message || 'Buyurtma yuborishda xatolik.';
      submitBtn.disabled = false;
      submitBtn.innerHTML = orig;
      return;
    }

    window.location.href = `order-success.html?number=${encodeURIComponent(res.order.number)}`;
  });
}

/**
 * Track & render "Yaqinda koʻrilganlar" (Recently Viewed)
 */
async function trackAndRenderRecentlyViewed() {
  if (!currentProduct) return;
  const KEY = 'valenzo_recent_v1';
  let recentIds = [];
  try {
    recentIds = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(recentIds)) recentIds = [];
  } catch {
    recentIds = [];
  }

  recentIds = [currentProduct.id, ...recentIds.filter(id => id !== currentProduct.id)].slice(0, 6);
  try {
    localStorage.setItem(KEY, JSON.stringify(recentIds));
  } catch {}

  const otherIds = recentIds.filter(id => id !== currentProduct.id).slice(0, 4);
  const section = document.getElementById('recently-viewed-section');
  const grid = document.getElementById('recently-viewed-grid');
  if (!section || !grid || otherIds.length === 0) return;

  try {
    const { products } = await getProducts();
    const list = otherIds.map(id => products.find(p => p.id === id)).filter(Boolean);
    if (list.length === 0) return;

    section.hidden = false;
    grid.innerHTML = list.map(product => `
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
        </div>
      </article>
    `).join('');
  } catch {}
}
