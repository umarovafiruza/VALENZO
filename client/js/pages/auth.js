/**
 * auth.js — Login and Registration page controller
 */

import { CONFIG } from '../config.js';
import { getCurrentUser, loginUser, registerUser } from '../api.js';

function getSafeNextUrl() {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return CONFIG.PATHS.ACCOUNT;
}

function showFieldError(input, message) {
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

function clearFieldError(input) {
  const group = input.closest('.form-group');
  if (!group) return;
  group.classList.remove('has-error');
  const errEl = group.querySelector('.form-error');
  if (errEl) errEl.textContent = '';
}

function showFormAlert(alertEl, message) {
  if (!alertEl) return;
  alertEl.textContent = message;
  alertEl.classList.add('is-visible');
}

function hideFormAlert(alertEl) {
  if (!alertEl) return;
  alertEl.textContent = '';
  alertEl.classList.remove('is-visible');
}

function attachClearOnInput(form, alertEl) {
  form.querySelectorAll('.form-input').forEach((input) => {
    input.addEventListener('input', () => {
      clearFieldError(input);
      hideFormAlert(alertEl);
    });
  });
}

async function initAuthPage() {
  const existingUser = await getCurrentUser();
  if (existingUser) {
    window.location.replace(getSafeNextUrl());
    return;
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    setupLoginForm(loginForm);
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    setupRegisterForm(registerForm);
  }
}

function setupLoginForm(form) {
  const alertEl = document.getElementById('auth-alert');
  const emailInput = form.querySelector('#login-email');
  const passwordInput = form.querySelector('#login-password');
  const submitBtn = form.querySelector('button[type="submit"]');

  attachClearOnInput(form, alertEl);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFormAlert(alertEl);

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let hasError = false;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFieldError(emailInput, 'Toʻgʻri email manzilini kiriting.');
      hasError = true;
    }

    if (!password) {
      showFieldError(passwordInput, 'Parolni kiriting.');
      hasError = true;
    }

    if (hasError) return;

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Tekshirilmoqda...';

    try {
      const user = await loginUser({ email, password });
      document.dispatchEvent(new CustomEvent('auth:changed', { detail: { user } }));
      window.location.href = getSafeNextUrl();
    } catch (err) {
      showFormAlert(alertEl, err.message || 'Tizimga kirishda xatolik yuz berdi.');
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

function setupRegisterForm(form) {
  const alertEl = document.getElementById('auth-alert');
  const nameInput = form.querySelector('#reg-name');
  const emailInput = form.querySelector('#reg-email');
  const phoneInput = form.querySelector('#reg-phone');
  const passwordInput = form.querySelector('#reg-password');
  const confirmInput = form.querySelector('#reg-password-confirm');
  const submitBtn = form.querySelector('button[type="submit"]');

  attachClearOnInput(form, alertEl);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFormAlert(alertEl);

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const password = passwordInput.value;
    const confirm = confirmInput.value;

    let hasError = false;

    if (name.length < 2) {
      showFieldError(nameInput, 'Ism kamida 2 ta belgidan iborat boʻlishi kerak.');
      hasError = true;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFieldError(emailInput, 'Toʻgʻri email manzilini kiriting.');
      hasError = true;
    }

    if (password.length < 6) {
      showFieldError(passwordInput, 'Parol kamida 6 ta belgidan iborat boʻlishi kerak.');
      hasError = true;
    }

    if (password !== confirm) {
      showFieldError(confirmInput, 'Parollar mos kelmadi.');
      hasError = true;
    }

    if (hasError) return;

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Yaratilmoqda...';

    try {
      const user = await registerUser({ name, email, phone, password });
      document.dispatchEvent(new CustomEvent('auth:changed', { detail: { user } }));
      window.location.href = getSafeNextUrl();
    } catch (err) {
      showFormAlert(alertEl, err.message || 'Roʻyxatdan oʻtishda xatolik yuz berdi.');
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuthPage);
} else {
  initAuthPage();
}
