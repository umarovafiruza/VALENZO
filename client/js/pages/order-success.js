/**
 * order-success.js — Order Confirmation Page Controller
 * Loads the persisted order by ?number=... via api.js and displays confirmation details.
 */

import { getOrderByNumber } from '../api.js';
import { CONFIG, formatPrice } from '../config.js';

const container = document.getElementById('order-success-content');

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatPaymentLabel(method) {
  return method === 'card_on_delivery'
    ? 'Yetkazib berilganda karta orqali'
    : 'Yetkazib berilganda naqd pul';
}

function formatStatusLabel(status) {
  const labels = {
    new: 'Yangi buyurtma',
    processing: 'Tayyorlanmoqda',
    shipped: 'Yuborilgan',
    delivered: 'Yetkazilgan',
    cancelled: 'Bekor qilingan'
  };
  return labels[status] || 'Yangi buyurtma';
}

const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'
];

function formatDate(isoStr) {
  try {
    const date = new Date(isoStr);
    if (isNaN(date.getTime())) return isoStr || '';
    const year = date.getFullYear();
    const month = UZ_MONTHS[date.getMonth()];
    const day = date.getDate();
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${year}-yil ${day}-${month}, ${hh}:${mm}`;
  } catch {
    return isoStr || '';
  }
}

async function renderOrderSuccess() {
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const orderNumber = params.get('number');
  const order = await getOrderByNumber(orderNumber);

  if (!order) {
    container.innerHTML = `
      <div class="order-success__header">
        <span class="eyebrow">Xatolik</span>
        <h1>Buyurtma topilmadi</h1>
        <p>
          Buyurtma raqami notoʻgʻri yoki maʼlumotlar saqlanmagan. Doʻkon katalogiga qaytishingiz mumkin.
        </p>
        <div class="order-success__actions">
          <a href="shop.html" class="btn">
            Xaridni davom ettirish <span class="btn__arrow">→</span>
          </a>
        </div>
      </div>
    `;
    return;
  }

  document.title = `Buyurtma ${order.number} — ${CONFIG.BRAND}`;

  const itemsHTML = (order.items || []).map(item => `
    <div class="checkout-item">
      <div>
        <div class="checkout-item__name">${escapeHTML(item.name_snapshot)}</div>
        <div class="checkout-item__meta">
          Oʻlcham: ${escapeHTML(item.size)} · ${escapeHTML(item.color)} · ${item.qty} dona
        </div>
      </div>
      <div class="checkout-item__price">${formatPrice(item.unit_price * item.qty)}</div>
    </div>
  `).join('');

  container.innerHTML = `
    <div class="order-success__header">
      <span class="eyebrow">Buyurtma qabul qilindi</span>
      <h1>Rahmat, ${escapeHTML(order.customer_name)}</h1>
      <div class="order-success__number">Buyurtma raqami: ${escapeHTML(order.number)}</div>
      <p>
        Buyurtmangiz muvaffaqiyatli rasmiylashtirildi. Tez orada menejerimiz ${escapeHTML(order.phone)} raqamiga qoʻngʻiroq qilib, yetkazib berish vaqtini kelishib oladi.
      </p>
    </div>

    <div class="order-success__meta-grid">
      <div class="order-meta-item">
        <span class="eyebrow">Holat</span>
        <div><span class="badge badge--dark">${escapeHTML(formatStatusLabel(order.status))}</span></div>
      </div>

      <div class="order-meta-item">
        <span class="eyebrow">Sana</span>
        <span class="order-meta-item__value">${escapeHTML(formatDate(order.created_at))}</span>
      </div>

      <div class="order-meta-item">
        <span class="eyebrow">Toʻlov usuli</span>
        <span class="order-meta-item__value">${escapeHTML(formatPaymentLabel(order.payment_method))}</span>
      </div>

      <div class="order-meta-item">
        <span class="eyebrow">Yetkazib berish manzili</span>
        <span class="order-meta-item__value">${escapeHTML(order.address)}</span>
      </div>

      ${order.note ? `
        <div class="order-meta-item" style="grid-column: 1 / -1;">
          <span class="eyebrow">Izoh</span>
          <span class="order-meta-item__value">${escapeHTML(order.note)}</span>
        </div>
      ` : ''}
    </div>

    <div class="order-success__items">
      <h2 style="font-size: 1.375rem; margin-bottom: var(--space-8);">Buyurtma tarkibi</h2>
      ${itemsHTML}

      <div class="checkout-summary__rows">
        <div class="checkout-summary__row">
          <span>Mahsulotlar</span>
          <span>${formatPrice(order.subtotal)}</span>
        </div>
        <div class="checkout-summary__row">
          <span>Yetkazib berish</span>
          <span>${order.shipping === 0 ? 'Bepul' : formatPrice(order.shipping)}</span>
        </div>
        <div class="checkout-summary__row checkout-summary__row--total">
          <span>Jami summa</span>
          <span class="checkout-summary__total-value">${formatPrice(order.total)}</span>
        </div>
      </div>
    </div>

    <div class="order-success__actions">
      <a href="shop.html" class="btn">
        Xaridni davom ettirish <span class="btn__arrow">→</span>
      </a>
      <a href="index.html" class="text-link">
        Bosh sahifaga qaytish <span class="text-link__arrow">→</span>
      </a>
    </div>
  `;
}

renderOrderSuccess();
