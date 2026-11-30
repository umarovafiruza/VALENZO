/**
 * admin-login.js — Admin authentication page
 */

import { getCurrentUser, loginUser, logoutUser } from '../api.js';

const form = document.getElementById('admin-login-form');
const alertEl = document.getElementById('admin-login-alert');
const emailInput = document.getElementById('admin-email');
const passwordInput = document.getElementById('admin-password');

function showAlert(msg) {
  alertEl.textContent = msg;
  alertEl.classList.add('is-visible');
}

async function init() {
  const user = await getCurrentUser();
  if (user && user.role === 'admin') {
    window.location.replace('/admin/index.html');
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertEl.classList.remove('is-visible');

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) {
      showAlert('Email va parolni kiriting.');
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Tekshirilmoqda...';

    try {
      const loggedIn = await loginUser({ email, password });
      if (loggedIn.role !== 'admin') {
        await logoutUser();
        showAlert('Sizda admin paneliga kirish huquqi yoʻq.');
        btn.disabled = false;
        btn.textContent = orig;
        return;
      }
      window.location.href = '/admin/index.html';
    } catch (err) {
      showAlert(err.message || 'Kirishda xatolik yuz berdi.');
      btn.disabled = false;
      btn.textContent = orig;
    }
  });
}

init();
