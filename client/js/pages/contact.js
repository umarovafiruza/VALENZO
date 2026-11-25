/**
 * contact.js — Contact Form Validation & Submission
 */

const form = document.getElementById('contact-form');
const successEl = document.getElementById('contact-success');

const validators = {
  name(val) {
    const trimmed = val.trim();
    if (!trimmed) return 'Iltimos, ismingizni kiriting.';
    if (trimmed.length < 2) return 'Ism kamida 2 ta harfdan iborat boʻlishi kerak.';
    return '';
  },
  phone(val) {
    const trimmed = val.trim();
    if (!trimmed) return 'Telefon raqami yoki Telegram manzilini kiriting.';
    if (trimmed.length < 5) return 'Aloqa maʼlumotini toʻliqroq kiriting.';
    return '';
  },
  message(val) {
    const trimmed = val.trim();
    if (!trimmed) return 'Iltimos, xabar matnini yozing.';
    if (trimmed.length < 10) return 'Xabar kamida 10 ta belgidan iborat boʻlishi kerak.';
    return '';
  }
};

function validateField(name) {
  if (!form || !validators[name]) return true;
  const input = form.elements[name];
  const group = form.querySelector(`[data-field="${name}"]`);
  if (!input || !group) return true;

  const errorEl = group.querySelector('.form-error');
  const msg = validators[name](input.value);

  if (msg) {
    group.classList.add('has-error');
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.hidden = false;
    }
    return false;
  }

  group.classList.remove('has-error');
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.hidden = true;
  }
  return true;
}

if (form) {
  ['name', 'phone', 'message'].forEach(field => {
    const el = form.elements[field];
    if (!el) return;
    el.addEventListener('blur', () => validateField(field));
    el.addEventListener('input', () => {
      const group = form.querySelector(`[data-field="${field}"]`);
      if (group && group.classList.contains('has-error')) {
        validateField(field);
      }
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (successEl) successEl.hidden = true;

    const validName = validateField('name');
    const validPhone = validateField('phone');
    const validMsg = validateField('message');

    if (!validName || !validPhone || !validMsg) {
      const firstError = form.querySelector('.has-error input, .has-error textarea');
      if (firstError) firstError.focus();
      return;
    }

    try {
      const existing = JSON.parse(localStorage.getItem('store_inquiries_v1') || '[]');
      existing.unshift({
        id: `inq-${Date.now()}`,
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        topic: form.elements.topic.value,
        message: form.elements.message.value.trim(),
        created_at: new Date().toISOString()
      });
      localStorage.setItem('store_inquiries_v1', JSON.stringify(existing));
    } catch (err) {
      console.error('Contact save error:', err);
    }

    form.reset();
    if (successEl) {
      successEl.hidden = false;
    }
  });
}
