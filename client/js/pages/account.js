/**
 * account.js — Authenticated Customer Account page controller
 * Handles profile edit, password change, saved addresses CRUD, and logout.
 */

import { CONFIG, formatPrice } from '../config.js';
import {
  getAccountProfile,
  updateAccountProfile,
  changeAccountPassword,
  createAddress,
  deleteAddress,
  getMyOrders,
  logoutUser
} from '../api.js';

let currentAddresses = [];
let currentOrders = [];

function showFeedback(el, type, message) {
  if (!el) return;
  el.textContent = message;
  el.className = `account-feedback is-visible account-feedback--${type}`;
}

function clearFeedback(el) {
  if (!el) return;
  el.textContent = '';
  el.className = 'account-feedback';
}

function setFieldError(input, message) {
  const group = input.closest('.form-group');
  if (!group) return;
  group.classList.add('has-error');
  let errEl = group.querySelector('.form-error');
  if (!errEl) {
    errEl = document.createElement('span');
    errEl.className = 'form-error';
    group.appendChild(errEl);
  }
  errEl.textContent = message;
}

function clearFormErrors(form) {
  form.querySelectorAll('.form-group').forEach((g) => {
    g.classList.remove('has-error');
    const err = g.querySelector('.form-error');
    if (err) err.textContent = '';
  });
}

function setupTabs() {
  const navBtns = document.querySelectorAll('.account-nav__btn[data-tab]');
  const panels = document.querySelectorAll('.account-panel[data-panel]');

  const activateTab = (target) => {
    navBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-tab') === target));
    panels.forEach((p) => p.classList.toggle('is-active', p.getAttribute('data-panel') === target));
  };

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activateTab(btn.getAttribute('data-tab'));
    });
  });

  const params = new URLSearchParams(window.location.search);
  const initialTab = window.location.pathname.endsWith('/orders')
    ? 'orders'
    : params.get('tab');
  if (initialTab && document.querySelector(`.account-nav__btn[data-tab="${initialTab}"]`)) {
    activateTab(initialTab);
  }
}

const ORDER_STATUS_LABELS = {
  new: 'Yangi',
  processing: 'Tayyorlanmoqda',
  shipped: 'Yuborilgan',
  delivered: 'Yetkazilgan',
  cancelled: 'Bekor qilingan'
};

function formatOrderDate(isoStr) {
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr || '';
  return d.toLocaleDateString('uz-UZ', { year: 'numeric', month: 'short', day: 'numeric' });
}

function renderOrders() {
  const listEl = document.getElementById('orders-list');
  if (!listEl) return;

  if (currentOrders.length === 0) {
    listEl.innerHTML = `<div class="address-empty">Sizda hali buyurtmalar yoʻq. <a href="/shop.html" class="auth-box__link">Katalogga oʻtish</a></div>`;
    return;
  }

  listEl.innerHTML = '';
  currentOrders.forEach((order) => {
    const card = document.createElement('article');
    card.className = 'order-card';

    const statusLabel = ORDER_STATUS_LABELS[order.status] || 'Yangi';
    const statusMod = order.status === 'cancelled'
      ? 'order-card__status--cancelled'
      : order.status === 'delivered'
        ? 'order-card__status--delivered'
        : '';

    const header = document.createElement('div');
    header.className = 'order-card__header';

    const left = document.createElement('div');
    const numEl = document.createElement('div');
    numEl.className = 'order-card__number';
    numEl.textContent = order.number;
    const dateEl = document.createElement('div');
    dateEl.className = 'order-card__date';
    dateEl.textContent = `${formatOrderDate(order.created_at)} · ${(order.items || []).length} xil mahsulot`;
    left.append(numEl, dateEl);

    const right = document.createElement('div');
    right.className = 'order-card__right';
    const totalEl = document.createElement('div');
    totalEl.className = 'order-card__total';
    totalEl.textContent = formatPrice(order.total);
    const statusEl = document.createElement('span');
    statusEl.className = `order-card__status ${statusMod}`.trim();
    statusEl.textContent = statusLabel;
    right.append(totalEl, statusEl);

    header.append(left, right);

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'order-card__toggle';
    toggleBtn.textContent = 'Tafsilotlarni koʻrish';

    const details = document.createElement('div');
    details.className = 'order-card__details';
    details.hidden = true;

    const paymentText = order.payment_method === 'card_on_delivery'
      ? 'Yetkazib berilganda karta orqali'
      : 'Yetkazib berilganda naqd pul';

    const meta = document.createElement('p');
    meta.className = 'order-card__meta';
    meta.textContent = `Manzil: ${order.address} · Toʻlov: ${paymentText}` + (order.note ? ` · Izoh: ${order.note}` : '');

    const itemsWrap = document.createElement('div');
    itemsWrap.className = 'order-card__items';
    (order.items || []).forEach((item) => {
      const row = document.createElement('div');
      row.className = 'order-card__item';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.textContent = item.name_snapshot;
      const sub = document.createElement('div');
      sub.className = 'order-card__item-meta';
      sub.textContent = `Oʻlcham: ${item.size} · ${item.color} · ${item.qty} dona`;
      info.append(title, sub);

      const price = document.createElement('div');
      price.textContent = formatPrice(item.unit_price * item.qty);

      row.append(info, price);
      itemsWrap.appendChild(row);
    });

    const totalsWrap = document.createElement('div');
    totalsWrap.className = 'order-card__totals';
    totalsWrap.innerHTML = `
      <div class="order-card__total-row"><span>Mahsulotlar</span><span>${formatPrice(order.subtotal)}</span></div>
      <div class="order-card__total-row"><span>Yetkazib berish</span><span>${order.shipping === 0 ? 'Bepul' : formatPrice(order.shipping)}</span></div>
      <div class="order-card__total-row order-card__total-row--grand"><span>Jami</span><span>${formatPrice(order.total)}</span></div>
    `;

    details.append(meta, itemsWrap, totalsWrap);

    toggleBtn.addEventListener('click', () => {
      const isHidden = details.hidden;
      details.hidden = !isHidden;
      toggleBtn.textContent = isHidden ? 'Yashirish' : 'Tafsilotlarni koʻrish';
    });

    card.append(header, toggleBtn, details);
    listEl.appendChild(card);
  });
}

function renderAddresses() {
  const listEl = document.getElementById('address-list');
  if (!listEl) return;

  if (currentAddresses.length === 0) {
    listEl.innerHTML = `<div class="address-empty">Hozircha saqlangan manzillar yoʻq. Quyidagi forma orqali qoʻshishingiz mumkin.</div>`;
    return;
  }

  listEl.innerHTML = '';
  currentAddresses.forEach((addr) => {
    const card = document.createElement('div');
    card.className = 'address-card';

    const info = document.createElement('div');

    const label = document.createElement('div');
    label.className = 'address-card__label';
    label.textContent = addr.label || 'Manzil';

    const city = document.createElement('div');
    city.className = 'address-card__city';
    city.textContent = addr.city;

    const street = document.createElement('p');
    street.className = 'address-card__text';
    street.textContent = [addr.street, addr.details, addr.phone].filter(Boolean).join(' · ');

    info.appendChild(label);
    info.appendChild(city);
    info.appendChild(street);

    const actions = document.createElement('div');
    actions.className = 'address-card__actions';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'address-card__delete';
    delBtn.textContent = 'Oʻchirish';
    delBtn.addEventListener('click', async () => {
      delBtn.disabled = true;
      delBtn.textContent = 'Oʻchirilmoqda...';
      try {
        await deleteAddress(addr.id);
        currentAddresses = currentAddresses.filter((a) => a.id !== addr.id);
        renderAddresses();
      } catch (err) {
        const fb = document.getElementById('address-feedback');
        showFeedback(fb, 'error', err.message || 'Manzilni oʻchirishda xatolik.');
        delBtn.disabled = false;
        delBtn.textContent = 'Oʻchirish';
      }
    });

    actions.appendChild(delBtn);
    card.appendChild(info);
    card.appendChild(actions);
    listEl.appendChild(card);
  });
}

async function initAccountPage() {
  const loadingEl = document.getElementById('account-loading');
  const contentEl = document.getElementById('account-content');

  try {
    const [data, orders] = await Promise.all([
      getAccountProfile(),
      getMyOrders().catch(() => [])
    ]);
    const { user, addresses } = data;
    currentAddresses = addresses || [];
    currentOrders = orders || [];

    document.getElementById('account-user-name').textContent = user.name;
    document.getElementById('account-user-email').textContent = user.email;

    // Populate profile form
    document.getElementById('profile-name').value = user.name || '';
    document.getElementById('profile-email').value = user.email || '';
    document.getElementById('profile-phone').value = user.phone || '';

    loadingEl.hidden = true;
    contentEl.hidden = false;

    setupTabs();
    renderOrders();
    renderAddresses();
    setupProfileForm();
    setupPasswordForm();
    setupAddressForm();
    setupLogoutButton();
  } catch (err) {
    if (err.status === 401) {
      const next = encodeURIComponent(window.location.pathname);
      window.location.replace(`${CONFIG.PATHS.LOGIN}?next=${next}`);
      return;
    }
    loadingEl.textContent = err.message || 'Hisob maʼlumotlarini yuklashda xatolik yuz berdi.';
  }
}

function setupProfileForm() {
  const form = document.getElementById('profile-form');
  const feedback = document.getElementById('profile-feedback');
  const nameInput = document.getElementById('profile-name');
  const phoneInput = document.getElementById('profile-phone');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    clearFeedback(feedback);

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();

    if (name.length < 2) {
      setFieldError(nameInput, 'Ism kamida 2 ta belgidan iborat boʻlishi kerak.');
      return;
    }

    const orig = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saqlanmoqda...';

    try {
      const updated = await updateAccountProfile({ name, phone });
      document.getElementById('account-user-name').textContent = updated.name;
      document.dispatchEvent(new CustomEvent('auth:changed', { detail: { user: updated } }));
      showFeedback(feedback, 'success', 'Profil maʼlumotlari saqlandi.');
    } catch (err) {
      showFeedback(feedback, 'error', err.message || 'Saqlashda xatolik yuz berdi.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = orig;
    }
  });
}

function setupPasswordForm() {
  const form = document.getElementById('password-form');
  const feedback = document.getElementById('password-feedback');
  const currentInput = document.getElementById('current-password');
  const newInput = document.getElementById('new-password');
  const confirmInput = document.getElementById('confirm-new-password');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    clearFeedback(feedback);

    const current_password = currentInput.value;
    const new_password = newInput.value;
    const confirm = confirmInput.value;

    let hasError = false;
    if (!current_password) {
      setFieldError(currentInput, 'Joriy parolni kiriting.');
      hasError = true;
    }
    if (new_password.length < 6) {
      setFieldError(newInput, 'Yangi parol kamida 6 ta belgidan iborat boʻlishi kerak.');
      hasError = true;
    }
    if (new_password !== confirm) {
      setFieldError(confirmInput, 'Yangi parollar mos kelmadi.');
      hasError = true;
    }
    if (hasError) return;

    const orig = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Yangilanmoqda...';

    try {
      await changeAccountPassword({ current_password, new_password });
      form.reset();
      showFeedback(feedback, 'success', 'Parol muvaffaqiyatli yangilandi.');
    } catch (err) {
      showFeedback(feedback, 'error', err.message || 'Parolni yangilashda xatolik.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = orig;
    }
  });
}

function setupAddressForm() {
  const form = document.getElementById('address-form');
  const feedback = document.getElementById('address-feedback');
  const labelInput = document.getElementById('addr-label');
  const cityInput = document.getElementById('addr-city');
  const streetInput = document.getElementById('addr-street');
  const detailsInput = document.getElementById('addr-details');
  const phoneInput = document.getElementById('addr-phone');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    clearFeedback(feedback);

    const label = labelInput.value.trim();
    const city = cityInput.value.trim();
    const street = streetInput.value.trim();
    const details = detailsInput.value.trim();
    const phone = phoneInput.value.trim();

    let hasError = false;
    if (city.length < 2) {
      setFieldError(cityInput, 'Shahar nomini kiriting.');
      hasError = true;
    }
    if (street.length < 4) {
      setFieldError(streetInput, 'Koʻcha va uy manzilini kiriting.');
      hasError = true;
    }
    if (hasError) return;

    const orig = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Qoʻshilmoqda...';

    try {
      const created = await createAddress({ label, city, street, details, phone });
      currentAddresses.unshift(created);
      renderAddresses();
      form.reset();
      showFeedback(feedback, 'success', 'Yangi manzil qoʻshildi.');
    } catch (err) {
      showFeedback(feedback, 'error', err.message || 'Manzil qoʻshishda xatolik.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = orig;
    }
  });
}

function setupLogoutButton() {
  const logoutBtn = document.getElementById('logout-btn');
  if (!logoutBtn) return;

  logoutBtn.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    logoutBtn.textContent = 'Chiqilmoqda...';
    try {
      await logoutUser();
    } catch {
      // Proceed with redirect even if session already expired
    }
    document.dispatchEvent(new CustomEvent('auth:changed', { detail: { user: null } }));
    window.location.href = CONFIG.PATHS.HOME;
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAccountPage);
} else {
  initAccountPage();
}
