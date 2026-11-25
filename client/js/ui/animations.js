/**
 * animations.js — Quiet Luxury Motion & Scroll Choreography
 * Implements DizaynContext.md Section 7:
 * - Line-by-line hero reveal
 * - IntersectionObserver scroll reveals with 80ms sibling stagger
 * - Desktop-only subtle hero parallax (transform3d + rAF)
 * - Automatic observation of dynamically rendered product tiles
 * - Full prefers-reduced-motion compliance
 */

let revealObserver = null;

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Reveal all elements immediately (used when reduced motion is enabled)
 */
function revealAllImmediately() {
  document.documentElement.classList.remove('has-js');
  document.querySelectorAll('[data-reveal], [data-reveal-lines]').forEach(el => {
    el.classList.add('is-visible');
  });
}

/**
 * Assign 80ms stagger delays to siblings inside the same parent container
 */
function assignStaggerDelays(elements) {
  const groups = new Map();
  elements.forEach(el => {
    if (el.dataset.revealReady) return;
    el.dataset.revealReady = '1';
    const parent = el.parentElement;
    if (!groups.has(parent)) {
      groups.set(parent, []);
    }
    groups.get(parent).push(el);
  });

  groups.forEach(siblings => {
    siblings.forEach((el, index) => {
      if (!el.style.getPropertyValue('--reveal-delay')) {
        const delay = Math.min(index * 80, 400);
        el.style.setProperty('--reveal-delay', `${delay}ms`);
      }
    });
  });
}

/**
 * Observe any [data-reveal] elements inside root
 * @param {ParentNode} root
 */
export function observeReveals(root = document) {
  if (prefersReducedMotion()) {
    revealAllImmediately();
    return;
  }

  const targets = Array.from(root.querySelectorAll('[data-reveal]:not(.is-visible)'));
  if (targets.length === 0) return;

  assignStaggerDelays(targets);

  if (!('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('is-visible'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -32px 0px'
      }
    );
  }

  targets.forEach(el => revealObserver.observe(el));
}

/**
 * Line-by-line hero heading entrance
 */
function initHeroLines() {
  const blocks = document.querySelectorAll('[data-reveal-lines]');
  if (blocks.length === 0) return;

  blocks.forEach(block => {
    const lines = block.querySelectorAll('.hero-line__inner');
    lines.forEach((line, idx) => {
      line.style.setProperty('--line-delay', `${idx * 110}ms`);
    });
  });

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      blocks.forEach(block => block.classList.add('is-visible'));
    });
  });
}

/**
 * Watch dynamic product grids so newly rendered tiles animate cleanly
 */
function initDynamicGridObserver() {
  const dynamicGrids = document.querySelectorAll('#bestsellers-grid, #products-grid, #related-products-grid');
  if (dynamicGrids.length === 0 || !('MutationObserver' in window)) return;

  const mutator = new MutationObserver((mutations) => {
    let addedTiles = false;
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        if (node.matches('.product-tile') && !node.hasAttribute('data-reveal')) {
          node.setAttribute('data-reveal', '');
          addedTiles = true;
        }
      });
    });

    if (addedTiles) {
      observeReveals();
    }
  });

  dynamicGrids.forEach(grid => mutator.observe(grid, { childList: true }));
}

/**
 * Desktop-only gentle hero parallax & sticky header scroll border
 */
function initScrollEffects() {
  const header = document.querySelector('.site-header');
  const parallaxTarget = document.querySelector('[data-parallax]');
  let ticking = false;

  function update() {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset;

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 12);
    }

    if (parallaxTarget && !prefersReducedMotion()) {
      if (window.innerWidth >= 960 && scrollY < window.innerHeight * 1.2) {
        const offset = Math.min(Math.max(scrollY * 0.12, 0), 84);
        parallaxTarget.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      } else {
        parallaxTarget.style.transform = '';
      }
    }
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });

  update();
}

export function initAnimations() {
  initScrollEffects();

  if (prefersReducedMotion()) {
    revealAllImmediately();
    return;
  }

  document.documentElement.classList.add('has-js');
  initHeroLines();
  observeReveals();
  initDynamicGridObserver();

  // Listen for OS reduced-motion preference changes
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener?.('change', (e) => {
      if (e.matches) revealAllImmediately();
    });
  }
}
