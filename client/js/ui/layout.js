/**
 * layout.js — Global Layout Management
 * Handles header, footer, dynamic brand injection, and mobile navigation modal.
 */

import { CONFIG } from '../config.js';

export function initLayout() {
  injectBrandNames();
  initMobileMenu();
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

  // Keyboard escape closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeMenu();
    }
  });
}

// Auto-init on DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLayout);
} else {
  initLayout();
}
