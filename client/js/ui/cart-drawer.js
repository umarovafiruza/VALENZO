/**
 * cart-drawer.js — Slide-over Cart Drawer UI & Focus Management
 * Handles rendering cart items, quantity updates, focus trapping, and Escape closing.
 */

import { getItems, getTotals, updateQty, removeItem, formatPrice } from '../cart.js';

let drawerEl = null;
let backdropEl = null;
let lastFocusedEl = null;
let stockNotices = new Map();

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Create drawer and backdrop DOM nodes once
 */
function ensureDrawerDOM() {
  if (drawerEl && backdropEl) return;

  backdropEl = document.createElement('div');
  backdropEl.className = 'cart-backdrop';
  backdropEl.setAttribute('aria-hidden', 'true');

  drawerEl = document.createElement('aside');
  drawerEl.className = 'cart-drawer';
  drawerEl.setAttribute('role', 'dialog');
  drawerEl.setAttribute('aria-modal', 'true');
  drawerEl.setAttribute('aria-labelledby', 'cart-drawer-title');
  drawerEl.setAttribute('aria-hidden', 'true');

  drawerEl.innerHTML = `
    <div class="cart-drawer__header">
      <div class="cart-drawer__title-group">
        <h2 class="cart-drawer__title" id="cart-drawer-title">Savat</h2>
        <span class="cart-drawer__count" data-cart-drawer-count>(0)</span>
      </div>
      <button type="button" class="cart-drawer__close" data-action="close-cart-drawer" aria-label="Savatni yopish">
        Yopish [×]
      </button>
    </div>

    <div class="cart-drawer__shipping-note" data-cart-shipping-note hidden></div>

    <div class="cart-drawer__body" data-cart-drawer-body></div>

    <div class="cart-drawer__footer" data-cart-drawer-footer hidden>
      <div class="cart-drawer__summary">
        <div class="cart-drawer__row">
          <span>Mahsulotlar</span>
          <span data-cart-subtotal>0 soʻm</span>
        </div>
        <div class="cart-drawer__row">
          <span>Yetkazib berish</span>
          <span data-cart-shipping>0 soʻm</span>
        </div>
        <div class="cart-drawer__row cart-drawer__row--total">
          <span>Jami</span>
          <span class="cart-drawer__total-price" data-cart-total>0 soʻm</span>
        </div>
      </div>

      <div class="cart-drawer__actions">
        <a href="/checkout.html" class="btn cart-drawer__checkout-btn">
          Rasmiylashtirish <span class="btn__arrow">→</span>
        </a>
        <a href="/cart.html" class="text-link cart-drawer__view-link">
          Savatni toʻliq koʻrish <span class="text-link__arrow">→</span>
        </a>
      </div>
    </div>
  `;

  document.body.appendChild(backdropEl);
  document.body.appendChild(drawerEl);

  // Close actions
  backdropEl.addEventListener('click', closeCartDrawer);
  drawerEl.querySelector('[data-action="close-cart-drawer"]').addEventListener('click', closeCartDrawer);

  // Event delegation for item controls inside drawer
  drawerEl.querySelector('[data-cart-drawer-body]').addEventListener('click', handleItemAction);
}

/**
 * Handle +, -, and remove clicks inside drawer
 */
function handleItemAction(e) {
  const btn = e.target.closest('[data-cart-action]');
  if (!btn) return;

  const action = btn.getAttribute('data-cart-action');
  const key = btn.getAttribute('data-item-key');
  if (!key) return;

  const items = getItems();
  const target = items.find(i => i.key === key);
  if (!target) return;

  if (action === 'increase') {
    const res = updateQty(key, target.qty + 1);
    if (!res.ok && res.message) {
      stockNotices.set(key, res.message);
      renderCartDrawer();
    } else {
      stockNotices.delete(key);
    }
  } else if (action === 'decrease') {
    stockNotices.delete(key);
    updateQty(key, target.qty - 1);
  } else if (action === 'remove') {
    stockNotices.delete(key);
    removeItem(key);
  }
}

/**
 * Render drawer contents from cart state
 */
export function renderCartDrawer() {
  ensureDrawerDOM();

  const items = getItems();
  const totals = getTotals();

  const countEl = drawerEl.querySelector('[data-cart-drawer-count]');
  const shippingNoteEl = drawerEl.querySelector('[data-cart-shipping-note]');
  const bodyEl = drawerEl.querySelector('[data-cart-drawer-body]');
  const footerEl = drawerEl.querySelector('[data-cart-drawer-footer]');

  countEl.textContent = `(${totals.itemCount})`;

  if (items.length === 0) {
    shippingNoteEl.hidden = true;
    footerEl.hidden = true;
    bodyEl.innerHTML = `
      <div class="cart-drawer__empty">
        <h3 class="cart-drawer__empty-title">Savatingiz boʻsh</h3>
        <p class="cart-drawer__empty-desc">
          Kolleksiyamizdagi klassik kostyum, koʻylak va trikotajlarni koʻrib chiqing.
        </p>
        <a href="/shop.html" class="btn">
          Kolleksiyani koʻrish <span class="btn__arrow">→</span>
        </a>
      </div>
    `;
    return;
  }

  // Shipping banner
  shippingNoteEl.hidden = false;
  if (totals.shipping === 0) {
    shippingNoteEl.classList.add('is-free');
    shippingNoteEl.textContent = 'Buyurtmangiz uchun bepul yetkazib berish qoʻllanildi';
  } else {
    shippingNoteEl.classList.remove('is-free');
    shippingNoteEl.textContent = `Bepul yetkazib berishgacha yana ${formatPrice(totals.freeShippingRemaining)} qoldi`;
  }

  // Render items
  bodyEl.innerHTML = items.map(item => {
    const lineTotal = item.price * item.qty;
    const notice = stockNotices.get(item.key);
    const atMaxStock = item.stock > 0 && item.qty >= item.stock;

    return `
      <div class="cart-item" data-item-key="${escapeHTML(item.key)}">
        <a href="/product.html?slug=${encodeURIComponent(item.slug)}" class="cart-item__media">
          ${escapeHTML(item.categoryName || 'Mahsulot')}
        </a>
        <div class="cart-item__content">
          <div>
            <div class="cart-item__top">
              <a href="/product.html?slug=${encodeURIComponent(item.slug)}" class="cart-item__name">
                ${escapeHTML(item.name)}
              </a>
              <span class="cart-item__price">${formatPrice(lineTotal)}</span>
            </div>
            <div class="cart-item__meta">
              <span>Oʻlcham: ${escapeHTML(item.size)}</span>
              <span>·</span>
              <span>${escapeHTML(item.color)}</span>
            </div>
          </div>

          <div>
            <div class="cart-item__controls">
              <div class="qty-stepper" aria-label="Miqdor boshqaruvi">
                <button
                  type="button"
                  class="qty-stepper__btn"
                  data-cart-action="decrease"
                  data-item-key="${escapeHTML(item.key)}"
                  aria-label="Miqdorni kamaytirish"
                >−</button>
                <span class="qty-stepper__value">${item.qty}</span>
                <button
                  type="button"
                  class="qty-stepper__btn"
                  data-cart-action="increase"
                  data-item-key="${escapeHTML(item.key)}"
                  aria-label="Miqdorni oshirish"
                  ${atMaxStock ? 'disabled' : ''}
                >+</button>
              </div>

              <button
                type="button"
                class="cart-item__remove"
                data-cart-action="remove"
                data-item-key="${escapeHTML(item.key)}"
              >Olib tashlash</button>
            </div>
            ${notice ? `<div class="cart-item__notice">${escapeHTML(notice)}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Footer totals
  footerEl.hidden = false;
  drawerEl.querySelector('[data-cart-subtotal]').textContent = formatPrice(totals.subtotal);
  drawerEl.querySelector('[data-cart-shipping]').textContent =
    totals.shipping === 0 ? 'Bepul' : formatPrice(totals.shipping);
  drawerEl.querySelector('[data-cart-total]').textContent = formatPrice(totals.total);
}

/**
 * Get focusable elements inside drawer for focus trapping
 */
function getFocusableElements() {
  if (!drawerEl) return [];
  const selectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');
  return Array.from(drawerEl.querySelectorAll(selectors)).filter(
    el => el.offsetParent !== null && !el.closest('[hidden]')
  );
}

/**
 * Handle Escape and Tab trapping while drawer is open
 */
function handleDrawerKeydown(e) {
  if (!drawerEl || !drawerEl.classList.contains('is-open')) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    closeCartDrawer();
    return;
  }

  if (e.key === 'Tab') {
    const focusables = getFocusableElements();
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

/**
 * Open cart drawer
 */
export function openCartDrawer() {
  ensureDrawerDOM();
  renderCartDrawer();

  lastFocusedEl = document.activeElement;
  backdropEl.classList.add('is-open');
  backdropEl.setAttribute('aria-hidden', 'false');
  drawerEl.classList.add('is-open');
  drawerEl.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  const closeBtn = drawerEl.querySelector('[data-action="close-cart-drawer"]');
  if (closeBtn) {
    closeBtn.focus();
  }
}

/**
 * Close cart drawer and restore focus
 */
export function closeCartDrawer() {
  if (!drawerEl || !backdropEl) return;

  backdropEl.classList.remove('is-open');
  backdropEl.setAttribute('aria-hidden', 'true');
  drawerEl.classList.remove('is-open');
  drawerEl.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';

  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
    lastFocusedEl = null;
  }
}

/**
 * Initialize cart drawer listeners
 */
export function initCartDrawer() {
  ensureDrawerDOM();
  renderCartDrawer();

  document.addEventListener('cart:changed', () => {
    renderCartDrawer();
  });

  document.addEventListener('keydown', handleDrawerKeydown);
}
