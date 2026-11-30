/**
 * admin.js — VALENZO Admin Panel Controller
 * Handles Dashboard, Products (with WebP upload & variants), Categories, Orders, Customers, and Settings.
 */

import { formatPrice } from '../config.js';
import { getCurrentUser, logoutUser } from '../api.js';

const STATUS_LABELS = {
  new: 'Yangi',
  processing: 'Jarayonda',
  shipped: 'Yuborilgan',
  delivered: 'Yetkazilgan',
  cancelled: 'Bekor'
};

let adminCategories = [];
let editorImages = [];

async function adminApi(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(!isFormData && options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    },
    ...options
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.ok) {
    const err = new Error(payload?.error?.message || `Xatolik (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return payload.data;
}

function showFeedback(id, type, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className = `admin-feedback is-visible admin-feedback--${type}`;
}

function clearFeedback(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = '';
  el.className = 'admin-feedback';
}

function formatDate(str) {
  const d = new Date(str);
  if (isNaN(d.getTime())) return str || '';
  return d.toLocaleDateString('uz-UZ', { year: 'numeric', month: 'short', day: 'numeric' });
}

function statusBadge(status) {
  const label = STATUS_LABELS[status] || status;
  const cls = status === 'cancelled'
    ? 'admin-status--cancelled'
    : status === 'delivered'
      ? 'admin-status--delivered'
      : '';
  return `<span class="admin-status ${cls}">${label}</span>`;
}

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ==========================================================================
   Init & Navigation
   ========================================================================== */

async function initAdmin() {
  const gate = document.getElementById('admin-gate');
  const app = document.getElementById('admin-app');

  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    window.location.replace('/admin/login.html');
    return;
  }

  gate.hidden = true;
  app.hidden = false;

  setupNavigation();
  setupLogout();
  setupProductEditor();
  setupCategoryForm();
  setupOrderFilters();
  setupSettingsForm();

  await Promise.all([
    loadDashboard(),
    loadCategories(),
    loadProducts(),
    loadOrders(),
    loadCustomers(),
    loadSettings()
  ]);
}

function setupNavigation() {
  const btns = document.querySelectorAll('.admin-nav__btn[data-tab]');
  const panels = document.querySelectorAll('.admin-panel[data-panel]');

  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      btns.forEach(b => b.classList.toggle('is-active', b === btn));
      panels.forEach(p => p.classList.toggle('is-active', p.getAttribute('data-panel') === target));
    });
  });
}

function setupLogout() {
  const btn = document.getElementById('admin-logout-btn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    await logoutUser().catch(() => {});
    window.location.href = '/admin/login.html';
  });
}

/* ==========================================================================
   1. Dashboard
   ========================================================================== */

async function loadDashboard() {
  const data = await adminApi('/api/admin/dashboard');
  const statsEl = document.getElementById('dashboard-stats');
  statsEl.innerHTML = `
    <div class="admin-stat">
      <div class="admin-stat__label">Bugungi buyurtmalar</div>
      <div class="admin-stat__value">${data.today.count}</div>
      <div class="admin-stat__sub">Tushum: ${formatPrice(data.today.revenue)}</div>
    </div>
    <div class="admin-stat">
      <div class="admin-stat__label">Haftalik buyurtmalar</div>
      <div class="admin-stat__value">${data.week.count}</div>
      <div class="admin-stat__sub">Tushum: ${formatPrice(data.week.revenue)}</div>
    </div>
    <div class="admin-stat">
      <div class="admin-stat__label">Kam qolgan variantlar</div>
      <div class="admin-stat__value">${data.lowStock.length}</div>
      <div class="admin-stat__sub">Zaxira ≤ 3 dona</div>
    </div>
  `;

  const recentBody = document.getElementById('dashboard-recent-orders');
  recentBody.innerHTML = data.recentOrders.length
    ? data.recentOrders.map(o => `
        <tr>
          <td>${escapeHTML(o.number)}</td>
          <td>${escapeHTML(o.customer_name)}</td>
          <td>${formatPrice(o.total)}</td>
          <td>${statusBadge(o.status)}</td>
        </tr>
      `).join('')
    : '<tr><td colspan="4">Hozircha buyurtmalar yoʻq.</td></tr>';

  const lowBody = document.getElementById('dashboard-low-stock');
  lowBody.innerHTML = data.lowStock.length
    ? data.lowStock.map(v => `
        <tr>
          <td>${escapeHTML(v.product_name)}</td>
          <td>${escapeHTML(v.size)} · ${escapeHTML(v.color_name)}</td>
          <td><span class="admin-status ${v.stock === 0 ? 'admin-status--cancelled' : ''}">${v.stock} dona</span></td>
        </tr>
      `).join('')
    : '<tr><td colspan="3">Barcha mahsulotlar zaxirasi yetarli.</td></tr>';
}

/* ==========================================================================
   2. Products & Upload
   ========================================================================== */

async function loadProducts() {
  const search = document.getElementById('prod-search').value.trim();
  const category = document.getElementById('prod-filter-cat').value || 'all';
  const qs = new URLSearchParams();
  if (search) qs.set('search', search);
  if (category !== 'all') qs.set('category', category);

  const data = await adminApi(`/api/admin/products?${qs.toString()}`);
  const tbody = document.getElementById('products-tbody');

  if (!data.products.length) {
    tbody.innerHTML = '<tr><td colspan="7">Mahsulotlar topilmadi.</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  data.products.forEach((p) => {
    const tr = document.createElement('tr');
    const imgHtml = p.primary_image
      ? `<img src="${escapeHTML(p.primary_image)}" alt="" class="admin-table__thumb">`
      : '<div class="admin-table__thumb"></div>';

    tr.innerHTML = `
      <td>${imgHtml}</td>
      <td>
        <strong>${escapeHTML(p.name)}</strong><br>
        <span style="font-size: 0.75rem; color: var(--color-ink-soft);">${escapeHTML(p.slug)}</span>
      </td>
      <td>${escapeHTML(p.category_name || p.category_id)}</td>
      <td>${formatPrice(p.price)}</td>
      <td>${p.total_stock} dona</td>
      <td>
        <span class="admin-status ${p.is_active ? 'admin-status--active' : 'admin-status--inactive'}">
          ${p.is_active ? 'Faol' : 'Nofaol'}
        </span>
      </td>
      <td>
        <div class="admin-table__actions">
          <button type="button" class="admin-action-btn" data-edit="${escapeHTML(p.id)}">Tahrirlash</button>
          <button type="button" class="admin-action-btn" data-toggle="${escapeHTML(p.id)}">${p.is_active ? 'Oʻchirish' : 'Yoqish'}</button>
          <button type="button" class="admin-action-btn admin-action-btn--danger" data-del="${escapeHTML(p.id)}">Oʻchirish (butunlay)</button>
        </div>
      </td>
    `;

    tr.querySelector('[data-edit]').addEventListener('click', () => openProductEditor(p.id));
    tr.querySelector('[data-toggle]').addEventListener('click', async () => {
      await adminApi(`/api/admin/products/${encodeURIComponent(p.id)}/toggle`, { method: 'PATCH' });
      await loadProducts();
    });
    tr.querySelector('[data-del]').addEventListener('click', async () => {
      if (!confirm(`"${p.name}" mahsulotini oʻchirishni tasdiqlaysizmi?`)) return;
      try {
        const res = await adminApi(`/api/admin/products/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
        if (res.deactivated) {
          showFeedback('products-feedback', 'success', res.message);
        } else {
          showFeedback('products-feedback', 'success', 'Mahsulot oʻchirildi.');
        }
        await loadProducts();
      } catch (err) {
        showFeedback('products-feedback', 'error', err.message);
      }
    });

    tbody.appendChild(tr);
  });
}

function setupProductEditor() {
  const editor = document.getElementById('product-editor');
  const form = document.getElementById('product-form');

  document.getElementById('new-product-btn').addEventListener('click', () => openProductEditor(null));
  document.getElementById('close-product-editor').addEventListener('click', () => {
    editor.hidden = true;
  });

  document.getElementById('prod-search').addEventListener('input', () => loadProducts());
  document.getElementById('prod-filter-cat').addEventListener('change', () => loadProducts());

  document.getElementById('prod-name').addEventListener('input', (e) => {
    if (!document.getElementById('prod-id').value) {
      document.getElementById('prod-slug').value = e.target.value
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-');
    }
  });

  document.getElementById('prod-image-upload').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await adminApi('/api/admin/upload', { method: 'POST', body: fd });
      editorImages.push(res.url);
      renderEditorImages();
      e.target.value = '';
    } catch (err) {
      showFeedback('products-feedback', 'error', err.message);
    }
  });

  document.getElementById('add-image-url-btn').addEventListener('click', () => {
    const input = document.getElementById('prod-image-url-input');
    const url = input.value.trim();
    if (!url) return;
    editorImages.push(url);
    input.value = '';
    renderEditorImages();
  });

  document.getElementById('add-variant-btn').addEventListener('click', () => {
    addVariantRow({ size: 'M', color_name: 'Qora', color_hex: '#15130F', stock: 5 });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFeedback('products-feedback');

    const id = document.getElementById('prod-id').value;
    const variants = Array.from(document.querySelectorAll('#prod-variants-list .admin-variant-row')).map(row => ({
      id: row.dataset.vid || undefined,
      size: row.querySelector('[data-v="size"]').value.trim(),
      color_name: row.querySelector('[data-v="color_name"]').value.trim(),
      color_hex: row.querySelector('[data-v="color_hex"]').value.trim(),
      stock: Number(row.querySelector('[data-v="stock"]').value) || 0
    }));

    const payload = {
      name: document.getElementById('prod-name').value.trim(),
      slug: document.getElementById('prod-slug').value.trim(),
      category_id: document.getElementById('prod-category').value,
      badge: document.getElementById('prod-badge').value.trim() || null,
      price: Number(document.getElementById('prod-price').value),
      compare_price: document.getElementById('prod-compare-price').value
        ? Number(document.getElementById('prod-compare-price').value)
        : null,
      description: document.getElementById('prod-desc').value.trim(),
      details: document.getElementById('prod-details').value.trim(),
      is_active: document.getElementById('prod-active').checked,
      images: editorImages,
      variants
    };

    try {
      if (id) {
        await adminApi(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        showFeedback('products-feedback', 'success', 'Mahsulot yangilandi.');
      } else {
        await adminApi('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        showFeedback('products-feedback', 'success', 'Yangi mahsulot qoʻshildi.');
      }
      editor.hidden = true;
      await Promise.all([loadProducts(), loadDashboard()]);
    } catch (err) {
      showFeedback('products-feedback', 'error', err.message);
    }
  });
}

async function openProductEditor(productId) {
  const editor = document.getElementById('product-editor');
  const title = document.getElementById('product-editor-title');
  const variantsList = document.getElementById('prod-variants-list');
  clearFeedback('products-feedback');

  variantsList.innerHTML = '';
  editorImages = [];

  if (!productId) {
    title.textContent = 'Yangi mahsulot';
    document.getElementById('prod-id').value = '';
    document.getElementById('product-form').reset();
    document.getElementById('prod-active').checked = true;
    addVariantRow({ size: '48', color_name: 'Toʻq koʻk', color_hex: '#1E2538', stock: 5 });
    renderEditorImages();
    editor.hidden = false;
    return;
  }

  const data = await adminApi(`/api/admin/products/${encodeURIComponent(productId)}`);
  const p = data.product;
  title.textContent = `Tahrirlash: ${p.name}`;
  document.getElementById('prod-id').value = p.id;
  document.getElementById('prod-name').value = p.name;
  document.getElementById('prod-slug').value = p.slug;
  document.getElementById('prod-category').value = p.category_id;
  document.getElementById('prod-badge').value = p.badge || '';
  document.getElementById('prod-price').value = p.price;
  document.getElementById('prod-compare-price').value = p.compare_price || '';
  document.getElementById('prod-desc').value = p.description || '';
  document.getElementById('prod-details').value = p.details || '';
  document.getElementById('prod-active').checked = Boolean(p.is_active);

  editorImages = [...(p.images || [])];
  renderEditorImages();
  (p.variants || []).forEach(v => addVariantRow(v));
  editor.hidden = false;
  editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderEditorImages() {
  const wrap = document.getElementById('prod-images-list');
  wrap.innerHTML = '';
  editorImages.forEach((url, idx) => {
    const chip = document.createElement('div');
    chip.className = 'admin-image-chip';
    chip.innerHTML = `
      <img src="${escapeHTML(url)}" alt="">
      <div style="display: flex; justify-content: space-between; font-size: 0.6875rem;">
        <button type="button" class="admin-action-btn" data-left="${idx}">←</button>
        <button type="button" class="admin-action-btn admin-action-btn--danger" data-rm="${idx}">×</button>
      </div>
    `;
    chip.querySelector('[data-left]').addEventListener('click', () => {
      if (idx === 0) return;
      [editorImages[idx - 1], editorImages[idx]] = [editorImages[idx], editorImages[idx - 1]];
      renderEditorImages();
    });
    chip.querySelector('[data-rm]').addEventListener('click', () => {
      editorImages.splice(idx, 1);
      renderEditorImages();
    });
    wrap.appendChild(chip);
  });
}

function addVariantRow(v) {
  const wrap = document.getElementById('prod-variants-list');
  const row = document.createElement('div');
  row.className = 'admin-variant-row';
  if (v.id) row.dataset.vid = v.id;

  row.innerHTML = `
    <input type="text" class="form-input" data-v="size" value="${escapeHTML(v.size || '')}" placeholder="Oʻlcham" required>
    <input type="text" class="form-input" data-v="color_name" value="${escapeHTML(v.color_name || '')}" placeholder="Rang nomi" required>
    <input type="text" class="form-input" data-v="color_hex" value="${escapeHTML(v.color_hex || '#15130F')}" placeholder="#15130F" required>
    <input type="number" class="form-input" data-v="stock" value="${Number(v.stock) || 0}" min="0" placeholder="Soni" required>
    <button type="button" class="admin-action-btn admin-action-btn--danger">Oʻchirish</button>
  `;
  row.querySelector('button').addEventListener('click', () => row.remove());
  wrap.appendChild(row);
}

/* ==========================================================================
   3. Categories
   ========================================================================== */

async function loadCategories() {
  const data = await adminApi('/api/admin/categories');
  adminCategories = data.categories || [];

  const filterSel = document.getElementById('prod-filter-cat');
  const prodCatSel = document.getElementById('prod-category');
  const prevFilter = filterSel.value;

  filterSel.innerHTML = '<option value="all">Barcha kategoriyalar</option>' +
    adminCategories.map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('');
  if (prevFilter) filterSel.value = prevFilter;

  prodCatSel.innerHTML = adminCategories
    .map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`)
    .join('');

  const tbody = document.getElementById('categories-tbody');
  tbody.innerHTML = '';
  adminCategories.forEach((c) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.sort_order}</td>
      <td><strong>${escapeHTML(c.name)}</strong></td>
      <td>${escapeHTML(c.slug)}</td>
      <td>${c.product_count}</td>
      <td>
        <div class="admin-table__actions">
          <button type="button" class="admin-action-btn" data-edit>Tahrirlash</button>
          <button type="button" class="admin-action-btn admin-action-btn--danger" data-del>Oʻchirish</button>
        </div>
      </td>
    `;
    tr.querySelector('[data-edit]').addEventListener('click', () => {
      document.getElementById('cat-edit-id').value = c.id;
      document.getElementById('cat-name').value = c.name;
      document.getElementById('cat-slug').value = c.slug;
      document.getElementById('cat-order').value = c.sort_order;
      document.getElementById('cat-desc').value = c.description || '';
    });
    tr.querySelector('[data-del]').addEventListener('click', async () => {
      if (!confirm(`"${c.name}" kategoriyasini oʻchirishni tasdiqlaysizmi?`)) return;
      try {
        await adminApi(`/api/admin/categories/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
        showFeedback('categories-feedback', 'success', 'Kategoriya oʻchirildi.');
        await loadCategories();
      } catch (err) {
        showFeedback('categories-feedback', 'error', err.message);
      }
    });
    tbody.appendChild(tr);
  });
}

function setupCategoryForm() {
  const form = document.getElementById('category-form');
  const reset = () => {
    form.reset();
    document.getElementById('cat-edit-id').value = '';
  };
  document.getElementById('cat-reset-btn').addEventListener('click', reset);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFeedback('categories-feedback');
    const id = document.getElementById('cat-edit-id').value;
    const payload = {
      name: document.getElementById('cat-name').value.trim(),
      slug: document.getElementById('cat-slug').value.trim(),
      sort_order: Number(document.getElementById('cat-order').value) || 0,
      description: document.getElementById('cat-desc').value.trim()
    };

    try {
      if (id) {
        await adminApi(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        showFeedback('categories-feedback', 'success', 'Kategoriya yangilandi.');
      } else {
        await adminApi('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        showFeedback('categories-feedback', 'success', 'Yangi kategoriya qoʻshildi.');
      }
      reset();
      await loadCategories();
    } catch (err) {
      showFeedback('categories-feedback', 'error', err.message);
    }
  });
}

/* ==========================================================================
   4. Orders
   ========================================================================== */

function setupOrderFilters() {
  document.getElementById('ord-filter-status').addEventListener('change', () => loadOrders());
  document.getElementById('ord-filter-date').addEventListener('change', () => loadOrders());
  document.getElementById('ord-clear-filters').addEventListener('click', () => {
    document.getElementById('ord-filter-status').value = 'all';
    document.getElementById('ord-filter-date').value = '';
    loadOrders();
  });
  document.getElementById('close-order-detail').addEventListener('click', () => {
    document.getElementById('order-detail-box').hidden = true;
  });
}

async function loadOrders() {
  const status = document.getElementById('ord-filter-status').value;
  const date = document.getElementById('ord-filter-date').value;
  const qs = new URLSearchParams();
  if (status && status !== 'all') qs.set('status', status);
  if (date) qs.set('date', date);

  const data = await adminApi(`/api/admin/orders?${qs.toString()}`);
  const tbody = document.getElementById('orders-tbody');

  if (!data.orders.length) {
    tbody.innerHTML = '<tr><td colspan="7">Buyurtmalar topilmadi.</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  data.orders.forEach((o) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHTML(o.number)}</strong></td>
      <td>${escapeHTML(o.customer_name)}</td>
      <td>${escapeHTML(o.phone)}</td>
      <td>${formatPrice(o.total)}</td>
      <td>${statusBadge(o.status)}</td>
      <td>${formatDate(o.created_at)}</td>
      <td><button type="button" class="admin-action-btn">Batafsil</button></td>
    `;
    tr.querySelector('button').addEventListener('click', () => openOrderDetail(o.id));
    tbody.appendChild(tr);
  });
}

async function openOrderDetail(orderId) {
  clearFeedback('orders-feedback');
  const data = await adminApi(`/api/admin/orders/${encodeURIComponent(orderId)}`);
  const o = data.order;

  const box = document.getElementById('order-detail-box');
  document.getElementById('order-detail-title').textContent = `Buyurtma: ${o.number}`;

  const body = document.getElementById('order-detail-body');
  body.innerHTML = `
    <p style="font-size: 0.875rem; color: var(--color-ink-soft); margin-bottom: var(--space-16);">
      Mijoz: <strong>${escapeHTML(o.customer_name)}</strong> · ${escapeHTML(o.phone)} · Manzil: ${escapeHTML(o.address)}
      ${o.note ? `<br>Mijoz izohi: ${escapeHTML(o.note)}` : ''}
    </p>
    <div style="margin-bottom: var(--space-24); border-top: 1px solid var(--color-line); padding-top: var(--space-16);">
      ${(o.items || []).map(i => `
        <div style="display: flex; justify-content: space-between; font-size: 0.875rem; padding: 6px 0;">
          <span>${escapeHTML(i.name_snapshot)} (${escapeHTML(i.size)}, ${escapeHTML(i.color)}) × ${i.qty}</span>
          <span>${formatPrice(i.unit_price * i.qty)}</span>
        </div>
      `).join('')}
      <div style="display: flex; justify-content: space-between; font-weight: 500; border-top: 1px solid var(--color-line); padding-top: 8px; margin-top: 8px;">
        <span>Jami (yetkazish: ${formatPrice(o.shipping)})</span>
        <span>${formatPrice(o.total)}</span>
      </div>
    </div>

    <form id="order-update-form" class="admin-form-grid">
      <div class="form-group">
        <label for="ord-edit-status" class="form-label">Holat</label>
        <select id="ord-edit-status" class="form-select">
          <option value="new" ${o.status === 'new' ? 'selected' : ''}>Yangi</option>
          <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>Jarayonda</option>
          <option value="shipped" ${o.status === 'shipped' ? 'selected' : ''}>Yuborilgan</option>
          <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Yetkazilgan</option>
          <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Bekor (zaxira qaytariladi)</option>
        </select>
      </div>
      <div class="form-group">
        <label for="ord-edit-note" class="form-label">Ichki izoh (faqat admin uchun)</label>
        <input type="text" id="ord-edit-note" class="form-input" value="${escapeHTML(o.internal_note || '')}">
      </div>
      <div>
        <button type="submit" class="btn btn--primary">Holatni saqlash</button>
      </div>
    </form>
  `;

  body.querySelector('#order-update-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await adminApi(`/api/admin/orders/${encodeURIComponent(o.id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: document.getElementById('ord-edit-status').value,
          internal_note: document.getElementById('ord-edit-note').value.trim()
        })
      });
      showFeedback('orders-feedback', 'success', 'Buyurtma holati yangilandi.');
      box.hidden = true;
      await Promise.all([loadOrders(), loadDashboard(), loadProducts()]);
    } catch (err) {
      showFeedback('orders-feedback', 'error', err.message);
    }
  });

  box.hidden = false;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ==========================================================================
   5. Customers
   ========================================================================== */

async function loadCustomers() {
  const data = await adminApi('/api/admin/customers');
  const tbody = document.getElementById('customers-tbody');

  if (!data.customers.length) {
    tbody.innerHTML = '<tr><td colspan="6">Hozircha roʻyxatdan oʻtgan mijozlar yoʻq.</td></tr>';
    return;
  }

  tbody.innerHTML = data.customers.map(c => `
    <tr>
      <td><strong>${escapeHTML(c.name)}</strong></td>
      <td>${escapeHTML(c.email)}</td>
      <td>${escapeHTML(c.phone || '—')}</td>
      <td>${c.orders_count} ta</td>
      <td>${formatPrice(c.total_spent)}</td>
      <td>${formatDate(c.created_at)}</td>
    </tr>
  `).join('');
}

/* ==========================================================================
   6. Settings
   ========================================================================== */

async function loadSettings() {
  const data = await adminApi('/api/admin/settings');
  const s = data.settings;
  document.getElementById('set-brand').value = s.brand_name;
  document.getElementById('set-phone').value = s.contact_phone;
  document.getElementById('set-shipping').value = s.shipping_flat;
  document.getElementById('set-free-threshold').value = s.free_shipping_threshold;

  const tgText = document.getElementById('tg-status-text');
  if (tgText) {
    tgText.textContent = s.telegram_configured
      ? 'Holat: Ulangan (yangi buyurtmalar Telegram ga yuboriladi).'
      : 'Holat: Ulanmagan. server/.env faylida TELEGRAM_BOT_TOKEN va TELEGRAM_ADMIN_CHAT_ID ni kiriting.';
  }
}

function setupSettingsForm() {
  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFeedback('settings-feedback');
    try {
      await adminApi('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          brand_name: document.getElementById('set-brand').value.trim(),
          contact_phone: document.getElementById('set-phone').value.trim(),
          shipping_flat: Number(document.getElementById('set-shipping').value),
          free_shipping_threshold: Number(document.getElementById('set-free-threshold').value)
        })
      });
      showFeedback('settings-feedback', 'success', 'Sozlamalar saqlandi.');
    } catch (err) {
      showFeedback('settings-feedback', 'error', err.message);
    }
  });

  const tgBtn = document.getElementById('tg-test-btn');
  if (tgBtn) {
    tgBtn.addEventListener('click', async () => {
      clearFeedback('settings-feedback');
      tgBtn.disabled = true;
      try {
        const res = await adminApi('/api/admin/telegram/test', { method: 'POST' });
        showFeedback('settings-feedback', 'success', res.message);
      } catch (err) {
        showFeedback('settings-feedback', 'error', err.message);
      } finally {
        tgBtn.disabled = false;
      }
    });
  }
}

initAdmin();
