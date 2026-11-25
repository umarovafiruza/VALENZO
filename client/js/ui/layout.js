/**
 * layout.js — Global Layout Management
 * Handles header, footer, dynamic brand injection, mobile navigation modal,
 * header cart counters, and the slide-over cart drawer.
 */

import { CONFIG } from '../config.js';
import { getTotals } from '../cart.js';
import { initCartDrawer, openCartDrawer } from './cart-drawer.js';
import { initAnimations } from './animations.js';

export function initLayout() {
  injectBrandNames();
  initMobileMenu();
  initHeaderCart();
  initCartDrawer();
  initNewsletterForms();
  initAnimations();
}

/**
 * Replaces any element with [data-brand] or {{BRAND}} text with CONFIG.BRAND
 */
export function injectBrandNames() {
  if (document.title.includes('{{BRAND}}')) {
    document.title = document.title.replace(/\{\{BRAND\}\}/g, CONFIG.BRAND);
  }

  document.querySelectorAll('[data-brand]').forEach(el => {
    el.textContent = CONFIG.BRAND;
  });

  // Replace text nodes containing {{BRAND}}
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue.includes('{{BRAND}}')) {
      node.nodeValue = node.nodeValue.replace(/\{\{BRAND\}\}/g, CONFIG.BRAND);
    }
  }
}

/**
 * Initializes mobile navigation modal open/close, wheel stepping, hover sync, and keyboard accessibility
 */
export function initMobileMenu() {
  const toggleBtn = document.querySelector('[data-action="toggle-mobile-menu"]');
  const closeBtn = document.querySelector('[data-action="close-mobile-menu"]');
  const modal = document.querySelector('.mobile-menu-modal');

  if (!modal) return;

  const navLinks = Array.from(modal.querySelectorAll('.mobile-menu-modal__nav .mobile-menu-modal__link'));
  let activeIndex = 0;
  let wheelAccumulator = 0;
  let lastWheelStepTime = 0;
  let touchStartY = null;

  const WHEEL_THRESHOLD = 30;
  const WHEEL_COOLDOWN_MS = 90;

  function setActiveLink(nextIndex) {
    if (navLinks.length === 0) return;
    const len = navLinks.length;
    activeIndex = ((nextIndex % len) + len) % len;

    navLinks.forEach((link, idx) => {
      const isActive = idx === activeIndex;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function findInitialIndex() {
    const currentFull = window.location.pathname + window.location.search;
    const matchIdx = navLinks.findIndex(link => {
      const href = link.getAttribute('href') || '';
      return href === currentFull || (href === window.location.pathname && !window.location.search);
    });
    return matchIdx >= 0 ? matchIdx : 0;
  }

  function openMenu() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    wheelAccumulator = 0;
    setActiveLink(findInitialIndex());
  }

  function closeMenu() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (toggleBtn && typeof toggleBtn.focus === 'function') {
      toggleBtn.focus();
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', openMenu);
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeMenu);
  }

  // Hover sync + close on link click
  navLinks.forEach((link, idx) => {
    link.addEventListener('mouseenter', () => setActiveLink(idx));
  });

  modal.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Mouse wheel cycling with infinite wrap
  modal.addEventListener('wheel', (e) => {
    if (!modal.classList.contains('is-open') || navLinks.length === 0) return;
    e.preventDefault();

    const now = performance.now();
    if (now - lastWheelStepTime < WHEEL_COOLDOWN_MS) {
      wheelAccumulator = 0;
      return;
    }

    wheelAccumulator += e.deltaY;
    if (Math.abs(wheelAccumulator) >= WHEEL_THRESHOLD) {
      const direction = wheelAccumulator > 0 ? 1 : -1;
      setActiveLink(activeIndex + direction);
      wheelAccumulator = 0;
      lastWheelStepTime = now;
    }
  }, { passive: false });

  // Touch swipe cycling inside fullscreen menu
  modal.addEventListener('touchstart', (e) => {
    if (!modal.classList.contains('is-open') || e.touches.length !== 1) return;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  modal.addEventListener('touchend', (e) => {
    if (!modal.classList.contains('is-open') || touchStartY === null || e.changedTouches.length === 0) return;
    const deltaY = touchStartY - e.changedTouches[0].clientY;
    touchStartY = null;
    if (Math.abs(deltaY) > 35) {
      setActiveLink(activeIndex + (deltaY > 0 ? 1 : -1));
    }
  }, { passive: true });

  // Keyboard navigation (Escape, ArrowUp, ArrowDown, Enter)
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveLink(activeIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveLink(activeIndex - 1);
    } else if (e.key === 'Enter') {
      const activeEl = document.activeElement;
      const insideHeaderOrFooter = activeEl && activeEl.closest('.mobile-menu-modal__header, .mobile-menu-modal__footer');
      if (!insideHeaderOrFooter && navLinks[activeIndex]) {
        e.preventDefault();
        navLinks[activeIndex].click();
      }
    }
  });
}

/**
 * Finds header cart links, keeps count synchronized, and opens drawer on click
 */
export function initHeaderCart() {
  const cartTriggers = getCartTriggers();

  updateHeaderCartCount(getTotals().itemCount);

  cartTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      // On cart.html itself, allow normal navigation/stay on page instead of opening drawer
      if (window.location.pathname.endsWith('/cart.html')) {
        return;
      }
      e.preventDefault();
      openCartDrawer();
    });
  });

  document.addEventListener('cart:changed', (e) => {
    const count = e.detail?.totals?.itemCount ?? getTotals().itemCount;
    updateHeaderCartCount(count);
  });
}

function getCartTriggers() {
  const explicit = Array.from(document.querySelectorAll('[data-cart-trigger]'));
  if (explicit.length > 0) return explicit;

  // Fallback: match existing header links labeled "Savat (...)"
  return Array.from(document.querySelectorAll('.site-utility__link, .mobile-cart-link')).filter(
    el => el.textContent.trim().toLowerCase().startsWith('savat')
  );
}

function updateHeaderCartCount(count) {
  const label = `Savat (${count})`;
  getCartTriggers().forEach(el => {
    el.textContent = label;
    el.setAttribute('aria-label', `Savat, ${count} ta mahsulot`);
  });
}

/**
 * Handles inline newsletter subscription feedback without browser alert()
 */
function initNewsletterForms() {
  document.querySelectorAll('.newsletter-form').forEach(form => {
    form.removeAttribute('onsubmit');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      if (!input) return;

      const email = input.value.trim();
      let msgEl = form.parentElement.querySelector('.newsletter-feedback');
      if (!msgEl) {
        msgEl = document.createElement('p');
        msgEl.className = 'newsletter-feedback';
        msgEl.style.fontSize = '0.875rem';
        msgEl.style.marginTop = 'var(--space-8)';
        msgEl.style.color = 'var(--color-on-dark)';
        form.insertAdjacentElement('afterend', msgEl);
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msgEl.textContent = 'Iltimos, toʻgʻri elektron pochta manzilini kiriting.';
        input.focus();
        return;
      }

      try {
        const list = JSON.parse(localStorage.getItem('store_newsletter_v1') || '[]');
        if (!list.includes(email)) {
          list.push(email);
          localStorage.setItem('store_newsletter_v1', JSON.stringify(list));
        }
      } catch {
        // Safe ignore if storage unavailable
      }

      form.reset();
      msgEl.textContent = 'Rahmat! Yangiliklarimizga muvaffaqiyatli obuna boʻldingiz.';
    });
  });
}

// Auto-init on DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLayout);
} else {
  initLayout();
}
