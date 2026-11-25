/**
 * layout.js — Global Layout Management
 * Handles header, footer, dynamic brand injection, mobile navigation modal,
 * header cart counters, and the slide-over cart drawer.
 */

import { CONFIG } from '../config.js';
import { getTotals } from '../cart.js';
import { initCartDrawer, openCartDrawer } from './cart-drawer.js';

export function initLayout() {
  injectBrandNames();
  initMobileMenu();
  initHeaderCart();
  initCartDrawer();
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
 * Initializes mobile navigation modal open/close and keyboard accessibility
 */
export function initMobileMenu() {
  const toggleBtn = document.querySelector('[data-action="toggle-mobile-menu"]');
  const closeBtn = document.querySelector('[data-action="close-mobile-menu"]');
  const modal = document.querySelector('.mobile-menu-modal');

  if (!modal) return;

  function openMenu() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', openMenu);
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeMenu);
  }

  // Close mobile menu when a navigation link inside it is clicked
  modal.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Keyboard escape closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeMenu();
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

// Auto-init on DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLayout);
} else {
  initLayout();
}
