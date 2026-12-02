/**
 * layout.js — Global Layout Management
 * Handles header, footer, dynamic brand injection, mobile navigation modal,
 * header cart counters, and the slide-over cart drawer.
 */

import { CONFIG, formatPrice } from '../config.js';
import { getTotals } from '../cart.js';
import { getWishlistCount } from '../wishlist.js';
import { getCurrentUser, getProducts } from '../api.js';
import { getCurrentLang, setCurrentLang, applyTranslations, t } from '../i18n.js';
import { initCartDrawer, openCartDrawer } from './cart-drawer.js';
import { initAnimations } from './animations.js';

export function initLayout() {
  injectBrandNames();
  initCleanDesktopNav();
  initHeaderSearch();
  initDesktopUtilityMenu();
  initMobileMenu();
  initHeaderCart();
  initHeaderWishlist();
  initHeaderAuth();
  initCartDrawer();
  initNewsletterForms();
  initAnimations();
  applyTranslations(getCurrentLang());
}

/**
 * Keeps desktop .site-nav minimal (4 links) so the header has generous breathing room
 */
function initCleanDesktopNav() {
  const nav = document.querySelector('.site-nav');
  if (!nav) return;

  const links = [
    { href: '/shop.html', label: 'Katalog' },
    { href: '/shop.html?category=suits', label: 'Kostyumlar' },
    { href: '/shop.html?category=shirts', label: 'Koʻylaklar' },
    { href: '/pages/journal.html', label: 'Jurnal' }
  ];

  const currentFull = window.location.pathname + window.location.search;
  nav.innerHTML = links.map((item) => {
    const isActive = currentFull === item.href || (item.href === '/shop.html' && window.location.pathname === '/shop.html' && !window.location.search);
    return `<a href="${item.href}" class="site-nav__link${isActive ? ' active' : ''}">${item.label}</a>`;
  }).join('');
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
 * Injects a live search bar into the desktop header between nav and utility
 */
function initHeaderSearch() {
  const inner = document.querySelector('.site-header__inner');
  const utility = document.querySelector('.site-utility');
  if (!inner || !utility || inner.querySelector('.header-search')) return;

  const wrap = document.createElement('div');
  wrap.className = 'header-search';
  wrap.innerHTML = `
    <input type="search" class="header-search__input" placeholder="Qidirish..." aria-label="Mahsulot qidirish" autocomplete="off">
    <div class="header-search__results" role="listbox"></div>
  `;
  inner.insertBefore(wrap, utility);

  const input = wrap.querySelector('.header-search__input');
  const resultsEl = wrap.querySelector('.header-search__results');
  let debounceTimer = null;

  const closeResults = () => {
    resultsEl.classList.remove('is-open');
  };

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const q = input.value.trim();
    if (q.length < 2) {
      closeResults();
      return;
    }

    debounceTimer = setTimeout(async () => {
      try {
        const { products } = await getProducts({ search: q, limit: 6 });
        if (!products.length) {
          resultsEl.innerHTML = '<div class="header-search__empty">Hech narsa topilmadi.</div>';
        } else {
          resultsEl.innerHTML = products.map(p => `
            <a href="/product.html?slug=${encodeURIComponent(p.slug)}" class="header-search__item">
              ${p.images?.[0] ? `<img src="/${p.images[0].replace(/^\//, '')}" alt="" class="header-search__thumb">` : ''}
              <div>
                <div class="header-search__name">${p.name}</div>
                <div class="header-search__price">${formatPrice(p.price)}</div>
              </div>
            </a>
          `).join('');
        }
        resultsEl.classList.add('is-open');
      } catch {
        closeResults();
      }
    }, 180);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      window.location.href = `/shop.html?search=${encodeURIComponent(input.value.trim())}`;
    } else if (e.key === 'Escape') {
      closeResults();
      input.blur();
    }
  });

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) closeResults();
  });
}

/**
 * Moves Qidiruv / Aloqa / Kirish / Sevimlilar out of the desktop top bar into the fullscreen burger menu,
 * leaving only Savat (0) · UZ · Menyu in .site-utility.
 */
function initDesktopUtilityMenu() {
  const desktopUtility = document.querySelector('.site-utility');
  if (!desktopUtility) return;

  const cartTrigger = desktopUtility.querySelector('[data-cart-trigger]')
    || Array.from(desktopUtility.querySelectorAll('.site-utility__link')).find(
      el => el.textContent.trim().toLowerCase().startsWith('savat')
    );

  desktopUtility.innerHTML = '';

  if (cartTrigger) {
    desktopUtility.appendChild(cartTrigger);
    const divider = document.createElement('span');
    divider.className = 'site-utility__divider';
    divider.textContent = '·';
    desktopUtility.appendChild(divider);
  }

  const langBtn = document.createElement('button');
  langBtn.type = 'button';
  langBtn.className = 'header-lang-btn';
  const langs = ['UZ', 'RU', 'EN'];
  let langIdx = Math.max(0, langs.indexOf(getCurrentLang()));
  langBtn.textContent = langs[langIdx];
  langBtn.setAttribute('aria-label', 'Tilni almashtirish');
  langBtn.addEventListener('click', () => {
    langIdx = (langIdx + 1) % langs.length;
    const next = setCurrentLang(langs[langIdx]);
    langBtn.textContent = next;
  });
  desktopUtility.appendChild(langBtn);

  const d2 = document.createElement('span');
  d2.className = 'site-utility__divider';
  d2.textContent = '·';
  desktopUtility.appendChild(d2);

  const menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.className = 'site-utility__link site-utility__menu-btn';
  menuBtn.setAttribute('data-action', 'toggle-mobile-menu');
  menuBtn.setAttribute('aria-label', 'Menyuni ochish');
  menuBtn.textContent = 'Menyu';
  desktopUtility.appendChild(menuBtn);
}

/**
 * Initializes mobile navigation modal open/close, 3D wheel (koleso) rotation, hover sync, and keyboard accessibility
 */
export function initMobileMenu() {
  const toggleBtns = Array.from(document.querySelectorAll('[data-action="toggle-mobile-menu"]'));
  const closeBtn = document.querySelector('[data-action="close-mobile-menu"]');
  const modal = document.querySelector('.mobile-menu-modal');
  let lastOpener = null;

  if (!modal) return;

  const navLinks = Array.from(modal.querySelectorAll('.mobile-menu-modal__nav .mobile-menu-modal__link'));
  const len = navLinks.length;

  let currentPos = 0;
  let targetPos = 0;
  let activeIndex = 0;
  let wheelRafId = null;
  let snapTimeoutId = null;
  let touchStartY = null;
  let touchStartPos = 0;

  function normalizeIndex(idx) {
    if (len === 0) return 0;
    return ((Math.round(idx) % len) + len) % len;
  }

  function updateActiveClasses(centerIdx) {
    activeIndex = normalizeIndex(centerIdx);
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

  function renderWheelFrame() {
    if (len === 0) return;

    const radius = Math.min(210, Math.max(150, window.innerHeight * 0.24));
    const angleStepDeg = 28;

    navLinks.forEach((link, i) => {
      // Shortest circular signed distance d in [-len/2, +len/2]
      let d = (i - currentPos) % len;
      if (d > len / 2) d -= len;
      if (d < -len / 2) d += len;

      const absD = Math.abs(d);
      const rad = (d * angleStepDeg * Math.PI) / 180;

      const y = Math.sin(rad) * radius;
      const z = (Math.cos(rad) - 1) * 140;
      const rotX = -d * 24;
      const scale = Math.max(0.68, 1.14 - absD * 0.14);
      const opacity = absD > 2.6 ? 0 : Math.max(0.14, 1 - absD * 0.3);

      link.style.transform = `translate3d(-50%, calc(-50% + ${y.toFixed(2)}px), ${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      link.style.opacity = opacity.toFixed(3);
      link.style.zIndex = String(Math.round(100 - absD * 10));
      link.style.pointerEvents = absD > 2.2 ? 'none' : 'auto';
    });

    updateActiveClasses(currentPos);
  }

  function tickWheel() {
    const diff = targetPos - currentPos;
    if (Math.abs(diff) < 0.001) {
      currentPos = targetPos;
      renderWheelFrame();
      wheelRafId = null;
      return;
    }

    currentPos += diff * 0.16;
    renderWheelFrame();
    wheelRafId = requestAnimationFrame(tickWheel);
  }

  function startWheelLoop() {
    if (!wheelRafId) {
      wheelRafId = requestAnimationFrame(tickWheel);
    }
  }

  function scheduleSnap() {
    clearTimeout(snapTimeoutId);
    snapTimeoutId = setTimeout(() => {
      targetPos = Math.round(targetPos);
      startWheelLoop();
    }, 110);
  }

  function rotateBy(deltaSteps, immediateSnap = true) {
    targetPos += deltaSteps;
    startWheelLoop();
    if (immediateSnap) {
      targetPos = Math.round(targetPos);
    } else {
      scheduleSnap();
    }
  }

  function rotateToIndex(index) {
    if (len === 0) return;
    let d = (index - targetPos) % len;
    if (d > len / 2) d -= len;
    if (d < -len / 2) d += len;
    targetPos += d;
    startWheelLoop();
  }

  function findInitialIndex() {
    const currentFull = window.location.pathname + window.location.search;
    const matchIdx = navLinks.findIndex(link => {
      const href = link.getAttribute('href') || '';
      return href === currentFull || (href === window.location.pathname && !window.location.search);
    });
    return matchIdx >= 0 ? matchIdx : 0;
  }

  function openMenu(opener = null) {
    lastOpener = opener;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const startIdx = findInitialIndex();
    currentPos = startIdx;
    targetPos = startIdx;
    renderWheelFrame();
  }

  function closeMenu() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    clearTimeout(snapTimeoutId);
    if (wheelRafId) {
      cancelAnimationFrame(wheelRafId);
      wheelRafId = null;
    }
    if (lastOpener && typeof lastOpener.focus === 'function') {
      lastOpener.focus();
    }
  }

  toggleBtns.forEach((btn) => {
    btn.addEventListener('click', () => openMenu(btn));
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeMenu);
  }

  // Hover rotates wheel smoothly to hovered link
  navLinks.forEach((link, idx) => {
    link.addEventListener('mouseenter', () => rotateToIndex(idx));
  });

  modal.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Continuous mouse wheel rotation (koleso)
  modal.addEventListener('wheel', (e) => {
    if (!modal.classList.contains('is-open') || len === 0) return;
    e.preventDefault();

    // Normalize wheel speed across physical mouse wheels & trackpads
    const step = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) / 95, 1.15);
    rotateBy(step, false);
  }, { passive: false });

  // Smooth touch drag rotation on mobile
  modal.addEventListener('touchstart', (e) => {
    if (!modal.classList.contains('is-open') || e.touches.length !== 1) return;
    clearTimeout(snapTimeoutId);
    touchStartY = e.touches[0].clientY;
    touchStartPos = targetPos;
  }, { passive: true });

  modal.addEventListener('touchmove', (e) => {
    if (!modal.classList.contains('is-open') || touchStartY === null || e.touches.length !== 1) return;
    const deltaY = touchStartY - e.touches[0].clientY;
    targetPos = touchStartPos + deltaY / 65;
    startWheelLoop();
  }, { passive: true });

  modal.addEventListener('touchend', () => {
    if (!modal.classList.contains('is-open') || touchStartY === null) return;
    touchStartY = null;
    targetPos = Math.round(targetPos);
    startWheelLoop();
  }, { passive: true });

  // Keyboard navigation (Escape, ArrowUp, ArrowDown, Enter)
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      rotateBy(1, true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      rotateBy(-1, true);
    } else if (e.key === 'Enter') {
      const activeEl = document.activeElement;
      const insideHeaderOrFooter = activeEl && activeEl.closest('.mobile-menu-modal__header, .mobile-menu-modal__footer');
      if (!insideHeaderOrFooter && navLinks[activeIndex]) {
        e.preventDefault();
        navLinks[activeIndex].click();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (modal.classList.contains('is-open')) {
      renderWheelFrame();
    }
  }, { passive: true });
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

/**
 * Ensures header & mobile menu have an auth link ("Kirish" <-> "Hisob")
 * and syncs it with GET /api/auth/me
 */
function initHeaderAuth() {
  const mobileFooter = document.querySelector('.mobile-menu-modal__footer');
  if (mobileFooter && !mobileFooter.querySelector('[data-auth-link]')) {
    const authLink = document.createElement('a');
    authLink.href = CONFIG.PATHS.LOGIN;
    authLink.setAttribute('data-auth-link', '');
    authLink.textContent = 'Kirish';

    const sep = document.createElement('span');
    sep.textContent = '·';

    mobileFooter.appendChild(sep);
    mobileFooter.appendChild(authLink);
  }

  const syncAuthLinks = async (providedUser) => {
    const user = providedUser !== undefined ? providedUser : await getCurrentUser();
    document.querySelectorAll('[data-auth-link]').forEach((el) => {
      if (user) {
        el.href = CONFIG.PATHS.ACCOUNT;
        el.textContent = 'Hisob';
        el.setAttribute('aria-label', `Shaxsiy hisob (${user.name})`);
      } else {
        el.href = CONFIG.PATHS.LOGIN;
        el.textContent = 'Kirish';
        el.setAttribute('aria-label', 'Tizimga kirish');
      }
    });
  };

  syncAuthLinks();

  document.addEventListener('auth:changed', (e) => {
    syncAuthLinks(e.detail?.user ?? null);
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
 * Adds "Sevimlilar (n)" link to burger menu footer and keeps count synced
 */
function initHeaderWishlist() {
  const mobileFooter = document.querySelector('.mobile-menu-modal__footer');
  if (mobileFooter && !mobileFooter.querySelector('[data-wishlist-link]')) {
    const link = document.createElement('a');
    link.href = CONFIG.PATHS.WISHLIST;
    link.setAttribute('data-wishlist-link', '');

    const sep = document.createElement('span');
    sep.textContent = '·';

    mobileFooter.appendChild(sep);
    mobileFooter.appendChild(link);
  }

  const updateWishlistCount = (count) => {
    document.querySelectorAll('[data-wishlist-link]').forEach((el) => {
      el.textContent = `Sevimlilar (${count})`;
      el.setAttribute('aria-label', `Sevimlilar, ${count} ta mahsulot`);
    });
  };

  updateWishlistCount(getWishlistCount());

  document.addEventListener('wishlist:changed', (e) => {
    const count = typeof e.detail?.count === 'number' ? e.detail.count : getWishlistCount();
    updateWishlistCount(count);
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
