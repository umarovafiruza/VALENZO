/**
 * checkout.js — Checkout Page Logic
 * Enforces non-empty cart guard, real-time field validation, +998 phone mask,
 * double-submit protection, and order creation via api.js.
 */

import { getItems, getTotals, clear, formatPrice } from '../cart.js';
import { createOrder, getCurrentUser } from '../api.js';

const form = document.getElementById('checkout-form');
const alertEl = document.getElementById('checkout-alert');
const submitBtn = document.getElementById('checkout-submit-btn');
const itemsContainer = document.getElementById('checkout-items');
const countEl = document.getElementById('checkout-count');
const subtotalEl = document.getElementById('checkout-subtotal');
const shippingEl = document.getElementById('checkout-shipping');
const totalEl = document.getElementById('checkout-total');
const phoneInput = document.getElementById('phone');
const paymentOptionsContainer = document.getElementById('payment-options');

let isSubmitting = false;

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Guard: redirect back to cart if empty
 */
function guardEmptyCart() {
  if (isSubmitting) return false;
  const items = getItems();
  if (items.length === 0) {
    window.location.replace('cart.html');
    return true;
  }
  return false;
}

/**
 * Format raw input into +998 XX XXX XX XX mask
 * @param {string} raw
 * @returns {string}
 */
function formatUzPhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  // Remove country prefix if present to normalize
  if (digits.startsWith('998')) {
    digits = digits.slice(3);
  }
  digits = digits.slice(0, 9);

  let result = '+998';
  if (digits.length > 0) result += ' ' + digits.slice(0, 2);
  if (digits.length > 2) result += ' ' + digits.slice(2, 5);
  if (digits.length > 5) result += ' ' + digits.slice(5, 7);
  if (digits.length > 7) result += ' ' + digits.slice(7, 9);
  return result;
}

/**
 * Field validators returning error string or '' when valid
 */
const validators = {
  customer_name(value) {
    const trimmed = value.trim();
    if (!trimmed) return 'Iltimos, ism va familiyangizni kiriting.';
    if (trimmed.length < 2) return 'Ism kamida 2 ta harfdan iborat boʻlishi kerak.';
    return '';
  },
  phone(value) {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '+998') return 'Iltimos, telefon raqamingizni kiriting.';
    if (!/^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(trimmed)) {
      return 'Telefon raqamini toʻliq kiriting (+998 90 123 45 67).';
    }
    return '';
  },
  email(value) {
    const trimmed = value.trim();
    if (!trimmed) return ''; // Optional field
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Elektron pochta manzili notoʻgʻri kiritildi.';
    }
    return '';
  },
  city(value) {
    if (!value.trim()) return 'Iltimos, shahar yoki viloyatni tanlang.';
    return '';
  },
  address(value) {
    const trimmed = value.trim();
    if (!trimmed) return 'Iltimos, yetkazib berish manzilini kiriting.';
    if (trimmed.length < 5) return 'Manzilni batafsilroq kiriting (koʻcha va uy raqami).';
    return '';
  }
};

/**
 * Validate a single field and update its DOM error state
 * @param {string} fieldName
 * @returns {boolean}
 */
function validateField(fieldName) {
  const validator = validators[fieldName];
  if (!validator || !form) return true;

  const input = form.elements[fieldName];
  const group = form.querySelector(`[data-field="${fieldName}"]`);
  if (!input || !group) return true;

  const errorEl = group.querySelector('.form-error');
  const errorMsg = validator(input.value);

  if (errorMsg) {
    group.classList.add('has-error');
    if (errorEl) {
      errorEl.textContent = errorMsg;
      errorEl.hidden = false;
    }
    input.setAttribute('aria-invalid', 'true');
    return false;
  }

  group.classList.remove('has-error');
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.hidden = true;
  }
  input.removeAttribute('aria-invalid');
  return true;
}

/**
 * Validate all required fields
 * @returns {boolean}
 */
function validateAll() {
  const fields = ['customer_name', 'phone', 'email', 'city', 'address'];
  let firstInvalidEl = null;
  let allValid = true;

  fields.forEach(name => {
    const valid = validateField(name);
    if (!valid) {
      allValid = false;
      if (!firstInvalidEl && form.elements[name]) {
        firstInvalidEl = form.elements[name];
      }
    }
  });

  if (firstInvalidEl) {
    firstInvalidEl.focus();
  }

  return allValid;
}

/**
 * Render cart summary in right column
 */
function renderSummary() {
  if (guardEmptyCart()) return;

  const items = getItems();
  const totals = getTotals();

  itemsContainer.innerHTML = items.map(item => `
    <div class="checkout-item">
      <div>
        <div class="checkout-item__name">${escapeHTML(item.name)}</div>
        <div class="checkout-item__meta">
          Oʻlcham: ${escapeHTML(item.size)} · ${escapeHTML(item.color)} · ${item.qty} dona
        </div>
      </div>
      <div class="checkout-item__price">${formatPrice(item.price * item.qty)}</div>
    </div>
  `).join('');

  countEl.textContent = totals.itemCount;
  subtotalEl.textContent = formatPrice(totals.subtotal);
  const discountRow = document.getElementById('checkout-discount-row');
  const discountEl = document.getElementById('checkout-discount');
  const promoCodeEl = document.getElementById('checkout-promo-code');
  if (discountRow && discountEl) {
    if (totals.discount > 0 && totals.promo) {
      discountRow.hidden = false;
      if (promoCodeEl) promoCodeEl.textContent = totals.promo.code;
      discountEl.textContent = `−${formatPrice(totals.discount)}`;
    } else {
      discountRow.hidden = true;
    }
  }
  shippingEl.textContent = totals.shipping === 0 ? 'Bepul' : formatPrice(totals.shipping);
  totalEl.textContent = formatPrice(totals.total);
}

/**
 * Initialize phone input masking & field listeners
 */
function initFormListeners() {
  if (!form) return;

  if (phoneInput) {
    phoneInput.addEventListener('focus', () => {
      if (!phoneInput.value.trim()) {
        phoneInput.value = '+998 ';
      }
    });

    phoneInput.addEventListener('blur', () => {
      if (phoneInput.value.trim() === '+998') {
        phoneInput.value = '';
      }
      validateField('phone');
    });

    phoneInput.addEventListener('input', (e) => {
      const raw = e.target.value;
      // Allow user to backspace down to empty
      if (raw.replace(/\D/g, '').length <= 3 && !raw.endsWith(' ')) {
        if (raw.length < 4) {
          e.target.value = '';
          return;
        }
      }
      e.target.value = formatUzPhone(raw);
      const group = form.querySelector('[data-field="phone"]');
      if (group && group.classList.contains('has-error')) {
        validateField('phone');
      }
    });
  }

  // Real-time validation on blur and live clear on input/change
  ['customer_name', 'email', 'city', 'address'].forEach(name => {
    const el = form.elements[name];
    if (!el) return;

    el.addEventListener('blur', () => validateField(name));

    const eventType = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(eventType, () => {
      const group = form.querySelector(`[data-field="${name}"]`);
      if (group && group.classList.contains('has-error') || el.tagName === 'SELECT') {
        validateField(name);
      }
    });
  });

  // Payment option card selection visual state
  if (paymentOptionsContainer) {
    paymentOptionsContainer.addEventListener('change', (e) => {
      const radio = e.target;
      if (radio.name !== 'payment_method') return;
      paymentOptionsContainer.querySelectorAll('.payment-option').forEach(label => {
        label.classList.toggle('is-selected', label.contains(radio) && radio.checked);
      });
    });
  }

  // Form submit handler
  form.addEventListener('submit', handleSubmit);
}

async function handleSubmit(e) {
  e.preventDefault();
  if (isSubmitting) return;

  if (alertEl) {
    alertEl.hidden = true;
    alertEl.textContent = '';
  }

  if (!validateAll()) {
    return;
  }

  const items = getItems();
  if (items.length === 0) {
    window.location.replace('cart.html');
    return;
  }

  // Lock button to prevent double-submit
  isSubmitting = true;
  const originalBtnHTML = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.setAttribute('aria-disabled', 'true');
  submitBtn.textContent = 'Tasdiqlanmoqda...';

  const selectedPayment = form.querySelector('input[name="payment_method"]:checked')?.value || 'cod';

  const result = await createOrder({
    customer_name: form.elements.customer_name.value,
    phone: form.elements.phone.value,
    email: form.elements.email.value,
    city: form.elements.city.value,
    address: form.elements.address.value,
    note: form.elements.note.value,
    payment_method: selectedPayment,
    items
  });

  if (!result.ok || !result.order) {
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.removeAttribute('aria-disabled');
    submitBtn.innerHTML = originalBtnHTML;

    if (alertEl) {
      alertEl.textContent = result.message || 'Buyurtmani yuborishda xatolik yuz berdi.';
      alertEl.hidden = false;
    }
    return;
  }

  // Clear localStorage cart and redirect to order-success page
  clear();
  window.location.href = `order-success.html?number=${encodeURIComponent(result.order.number)}`;
}

async function prefillCustomerInfo() {
  if (!form) return;
  const user = await getCurrentUser();
  if (!user) return;

  if (form.elements.customer_name && !form.elements.customer_name.value.trim()) {
    form.elements.customer_name.value = user.name || '';
  }
  if (form.elements.email && !form.elements.email.value.trim()) {
    form.elements.email.value = user.email || '';
  }
  if (form.elements.phone && !form.elements.phone.value.trim() && user.phone) {
    form.elements.phone.value = formatUzPhone(user.phone);
  }
}

// Initialize checkout page
if (!guardEmptyCart()) {
  renderSummary();
  initFormListeners();
  prefillCustomerInfo();
  document.addEventListener('cart:changed', renderSummary);
}
