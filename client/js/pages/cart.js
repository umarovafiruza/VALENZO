/**
 * cart.js (page) — Full Cart Page Controller
 * Renders full cart items table, order summary, shipping thresholds, and empty state.
 */

import { getItems, getTotals, updateQty, removeItem, clear, formatPrice, applyPromoCode, removePromoCode } from '../cart.js';

const container = document.getElementById('cart-page-content');
const stockNotices = new Map();

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCartPage() {
  if (!container) return;

  const items = getItems();
  const totals = getTotals();

  if (items.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <h2 class="cart-empty__title">Savatingiz hozircha boʻsh</h2>
        <p class="cart-empty__desc">
          Oʻzingizga mos klassik kostyum, koʻylak yoki trikotaj mahsulotlarini katalogimizdan tanlashingiz mumkin.
        </p>
        <a href="shop.html" class="btn">
          Kolleksiyani koʻrish <span class="btn__arrow">→</span>
        </a>
      </div>
    `;
    return;
  }

  const shippingBannerHTML = totals.shipping === 0
    ? `<div class="cart-summary__shipping-note is-free">Buyurtmangiz uchun bepul yetkazib berish qoʻllanildi</div>`
    : `<div class="cart-summary__shipping-note">Bepul yetkazib berishgacha yana ${formatPrice(totals.freeShippingRemaining)} qoldi</div>`;

  const itemsHTML = items.map(item => {
    const lineTotal = item.price * item.qty;
    const notice = stockNotices.get(item.key);
    const atMaxStock = item.stock > 0 && item.qty >= item.stock;

    return `
      <article class="cart-list-item" data-item-key="${escapeHTML(item.key)}">
        <a href="product.html?slug=${encodeURIComponent(item.slug)}" class="cart-list-item__media">
          ${escapeHTML(item.categoryName || 'Mahsulot')}
        </a>

        <div class="cart-list-item__body">
          <div class="cart-list-item__top">
            <div>
              <h2 class="cart-list-item__name">
                <a href="product.html?slug=${encodeURIComponent(item.slug)}">${escapeHTML(item.name)}</a>
              </h2>
              <div class="cart-list-item__meta">
                <span>Oʻlcham: ${escapeHTML(item.size)}</span>
                <span>·</span>
                <span>Rang: ${escapeHTML(item.color)}</span>
              </div>
              <div class="cart-list-item__unit-price">
                Dona narxi: ${formatPrice(item.price)}
              </div>
            </div>
            <div class="cart-list-item__line-total">
              ${formatPrice(lineTotal)}
            </div>
          </div>

          <div>
            <div class="cart-list-item__bottom">
              <div class="qty-stepper" aria-label="Miqdorni oʻzgartirish">
                <button
                  type="button"
                  class="qty-stepper__btn"
                  data-page-cart-action="decrease"
                  data-item-key="${escapeHTML(item.key)}"
                  aria-label="Miqdorni kamaytirish"
                >−</button>
                <span class="qty-stepper__value">${item.qty}</span>
                <button
                  type="button"
                  class="qty-stepper__btn"
                  data-page-cart-action="increase"
                  data-item-key="${escapeHTML(item.key)}"
                  aria-label="Miqdorni oshirish"
                  ${atMaxStock ? 'disabled' : ''}
                >+</button>
              </div>

              <button
                type="button"
                class="cart-item__remove"
                data-page-cart-action="remove"
                data-item-key="${escapeHTML(item.key)}"
              >Olib tashlash</button>
            </div>
            ${notice ? `<div class="cart-item__notice">${escapeHTML(notice)}</div>` : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');

  container.innerHTML = `
    <div class="cart-layout">
      <div>
        <div class="cart-list">
          ${itemsHTML}
        </div>
        <div class="cart-list-actions">
          <button type="button" class="text-link" data-page-cart-action="clear">
            Savatni tozalash <span class="text-link__arrow">→</span>
          </button>
        </div>
      </div>

      <aside class="cart-summary" aria-label="Buyurtma xulosasi">
        <h2 class="cart-summary__title">Buyurtma xulosasi</h2>
        ${shippingBannerHTML}

        <div class="cart-summary__rows">
          <div class="cart-summary__row">
            <span>Mahsulotlar (${totals.itemCount} dona)</span>
            <span>${formatPrice(totals.subtotal)}</span>
          </div>
          ${totals.discount > 0 ? `
          <div class="cart-summary__row" style="color: var(--color-success);">
            <span>Chegirma (${escapeHTML(totals.promo?.code)})</span>
            <span>−${formatPrice(totals.discount)}</span>
          </div>` : ''}
          <div class="cart-summary__row">
            <span>Yetkazib berish</span>
            <span>${totals.shipping === 0 ? 'Bepul' : formatPrice(totals.shipping)}</span>
          </div>
          <div class="cart-summary__row cart-summary__row--total">
            <span>Jami toʻlov</span>
            <span class="cart-summary__total-value">${formatPrice(totals.total)}</span>
          </div>
        </div>

        <div style="margin: var(--space-24) 0; padding: var(--space-16) 0; border-top: 1px solid var(--color-line); border-bottom: 1px solid var(--color-line);">
          <div style="display: flex; gap: var(--space-8); align-items: flex-end;">
            <input type="text" id="promo-input" class="form-input" placeholder="Promokod (masalan: VALENZO10)" value="${escapeHTML(totals.promo?.code || '')}" style="flex: 1; padding: 8px 0;">
            ${totals.promo
              ? '<button type="button" class="text-link" data-page-cart-action="remove-promo">Bekor</button>'
              : '<button type="button" class="text-link" data-page-cart-action="apply-promo">Qoʻllash</button>'}
          </div>
          <div id="promo-msg" style="font-size: 0.75rem; margin-top: 6px; color: var(--color-ink-soft);"></div>
        </div>

        <p class="cart-summary__note">
          Toʻlov mahsulot yetkazib berilganda naqd pul yoki bank kartasi orqali amalga oshiriladi.
        </p>

        <div class="cart-summary__cta">
          <a href="checkout.html" class="btn cart-summary__checkout">
            Rasmiylashtirish <span class="btn__arrow">→</span>
          </a>
        </div>
      </aside>
    </div>
  `;
}

function handleAction(e) {
  const btn = e.target.closest('[data-page-cart-action]');
  if (!btn) return;

  const action = btn.getAttribute('data-page-cart-action');

  if (action === 'clear') {
    stockNotices.clear();
    clear();
    return;
  }

  if (action === 'apply-promo') {
    const input = document.getElementById('promo-input');
    const msgEl = document.getElementById('promo-msg');
    const res = applyPromoCode(input ? input.value : '');
    if (!res.ok && msgEl) {
      msgEl.style.color = 'var(--color-error)';
      msgEl.textContent = res.message;
    }
    return;
  }

  if (action === 'remove-promo') {
    removePromoCode();
    return;
  }

  const key = btn.getAttribute('data-item-key');
  if (!key) return;

  const target = getItems().find(i => i.key === key);
  if (!target) return;

  if (action === 'increase') {
    const res = updateQty(key, target.qty + 1);
    if (!res.ok && res.message) {
      stockNotices.set(key, res.message);
      renderCartPage();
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

if (container) {
  container.addEventListener('click', handleAction);
  renderCartPage();
  document.addEventListener('cart:changed', renderCartPage);
}
