/**
 * i18n.js — Lightweight UZ / RU / EN Localization System
 * Persists selected language in localStorage ('valenzo_lang') and translates
 * shared navigation, homepage sections, product actions, and footer labels.
 */

const LANG_KEY = 'valenzo_lang';

const DICTIONARY = {
  uz: {
    nav_catalog: 'Katalog',
    nav_suits: 'Kostyumlar',
    nav_shirts: 'Koʻylaklar',
    nav_journal: 'Jurnal',
    search_placeholder: 'Qidirish...',
    cart_word: 'Savat',
    menu_word: 'Menyu',
    close_word: 'Yopish [×]',
    wishlist_word: 'Sevimlilar',
    login_word: 'Kirish',
    account_word: 'Hisob',
    contact_word: 'Aloqa',
    hero_eyebrow: 'Yangi toʻplam · 2026',
    hero_title_1: 'Yangi kuzgi dizaynlarimiz',
    hero_title_2: 'bilan tanishing',
    hero_desc: 'Sokin dunyo uchun zamonaviy klassika. Italiya jun matolari, aniq bichim va vaqtdan oʻtmaydigan uslub.',
    hero_cta: 'Batafsil',
    hero_secondary: 'Kolleksiya',
    cat_eyebrow: 'Asosiy boʻlimlar',
    cat_title: 'Kategoriya boʻyicha tanlang',
    all_products: 'Barcha mahsulotlar',
    best_eyebrow: 'Tanlanganlar',
    best_title: 'Bestseller mahsulotlar',
    view_all: 'Barchasini koʻrish',
    add_to_cart: 'Savatga solish',
    save_btn: 'Saqlash',
    saved_btn: 'Sevimlilarda',
    quick_order_btn: '1-bosishda buyurtma',
    size_helper_toggle: 'Menga qaysi oʻlcham mos?',
    size_helper_calc: 'Oʻlchamni aniqlash',
    back_to_shop: '← Katalogga qaytish',
    recently_viewed_eyebrow: 'Sizning tarixingiz',
    recently_viewed_title: 'Yaqinda koʻrilganlar',
    cart_eyebrow: 'Xarid savati',
    cart_title: 'Savatingiz',
    wishlist_eyebrow: 'Tanlanganlar',
    wishlist_title: 'Sevimlilar'
  },
  ru: {
    nav_catalog: 'Каталог',
    nav_suits: 'Костюмы',
    nav_shirts: 'Сорочки',
    nav_journal: 'Журнал',
    search_placeholder: 'Поиск...',
    cart_word: 'Корзина',
    menu_word: 'Меню',
    close_word: 'Закрыть [×]',
    wishlist_word: 'Избранное',
    login_word: 'Войти',
    account_word: 'Кабинет',
    contact_word: 'Контакты',
    hero_eyebrow: 'Новая коллекция · 2026',
    hero_title_1: 'Откройте новые',
    hero_title_2: 'осенние образы',
    hero_desc: 'Современная классика для спокойного мира. Итальянская шерсть, точный крой и вневременной стиль.',
    hero_cta: 'Подробнее',
    hero_secondary: 'Коллекция',
    cat_eyebrow: 'Основные разделы',
    cat_title: 'Выбор по категориям',
    all_products: 'Все товары',
    best_eyebrow: 'Избранное',
    best_title: 'Бестселлеры',
    view_all: 'Смотреть все',
    add_to_cart: 'В корзину',
    save_btn: 'Сохранить',
    saved_btn: 'В избранном',
    quick_order_btn: 'Заказ в 1 клик',
    size_helper_toggle: 'Какой размер мне подойдёт?',
    size_helper_calc: 'Подобрать размер',
    back_to_shop: '← Назад в каталог',
    recently_viewed_eyebrow: 'Ваша история',
    recently_viewed_title: 'Недавно просмотренные',
    cart_eyebrow: 'Корзина покупок',
    cart_title: 'Ваша корзина',
    wishlist_eyebrow: 'Избранное',
    wishlist_title: 'Избранные товары'
  },
  en: {
    nav_catalog: 'Catalog',
    nav_suits: 'Suits',
    nav_shirts: 'Shirts',
    nav_journal: 'Journal',
    search_placeholder: 'Search...',
    cart_word: 'Bag',
    menu_word: 'Menu',
    close_word: 'Close [×]',
    wishlist_word: 'Wishlist',
    login_word: 'Sign In',
    account_word: 'Account',
    contact_word: 'Contact',
    hero_eyebrow: 'New Collection · 2026',
    hero_title_1: 'Discover our new',
    hero_title_2: 'autumn tailoring',
    hero_desc: 'Modern classics for a quiet world. Fine Italian wool, considered tailoring, and timeless elegance.',
    hero_cta: 'Explore',
    hero_secondary: 'Collection',
    cat_eyebrow: 'Collections',
    cat_title: 'Shop by Category',
    all_products: 'All Products',
    best_eyebrow: 'Curated',
    best_title: 'Bestsellers',
    view_all: 'View All',
    add_to_cart: 'Add to Bag',
    save_btn: 'Save',
    saved_btn: 'Saved',
    quick_order_btn: '1-Click Order',
    size_helper_toggle: 'What size fits me?',
    size_helper_calc: 'Find My Size',
    back_to_shop: '← Back to Catalog',
    recently_viewed_eyebrow: 'Your History',
    recently_viewed_title: 'Recently Viewed',
    cart_eyebrow: 'Shopping Bag',
    cart_title: 'Your Bag',
    wishlist_eyebrow: 'Saved Items',
    wishlist_title: 'Wishlist'
  }
};

export function getCurrentLang() {
  const saved = (localStorage.getItem(LANG_KEY) || 'UZ').toUpperCase();
  return ['UZ', 'RU', 'EN'].includes(saved) ? saved : 'UZ';
}

export function setCurrentLang(lang) {
  const code = ['UZ', 'RU', 'EN'].includes(lang) ? lang : 'UZ';
  localStorage.setItem(LANG_KEY, code);
  applyTranslations(code);
  document.dispatchEvent(new CustomEvent('lang:changed', { detail: { lang: code } }));
  return code;
}

export function t(key) {
  const lang = getCurrentLang().toLowerCase();
  return DICTIONARY[lang]?.[key] || DICTIONARY.uz[key] || key;
}

export function applyTranslations(langCode = getCurrentLang()) {
  const code = langCode.toLowerCase();
  const dict = DICTIONARY[code] || DICTIONARY.uz;
  document.documentElement.lang = code;

  // Header search
  const searchInput = document.querySelector('.header-search__input');
  if (searchInput) searchInput.placeholder = dict.search_placeholder;

  // Desktop nav links (ordered: Catalog, Suits, Shirts, Journal)
  const navLinks = document.querySelectorAll('.site-nav .site-nav__link');
  const navKeys = ['nav_catalog', 'nav_suits', 'nav_shirts', 'nav_journal'];
  navLinks.forEach((el, idx) => {
    if (navKeys[idx] && dict[navKeys[idx]]) el.textContent = dict[navKeys[idx]];
  });

  // Menu & close buttons
  document.querySelectorAll('[data-action="toggle-mobile-menu"]').forEach(el => {
    el.textContent = dict.menu_word;
  });
  const closeBtn = document.querySelector('[data-action="close-mobile-menu"]');
  if (closeBtn) closeBtn.textContent = dict.close_word;

  // Cart & wishlist counters (preserve count inside parentheses)
  document.querySelectorAll('[data-cart-trigger]').forEach(el => {
    const m = el.textContent.match(/\((\d+)\)/);
    const count = m ? m[1] : '0';
    el.textContent = `${dict.cart_word} (${count})`;
  });
  document.querySelectorAll('[data-wishlist-link]').forEach(el => {
    const m = el.textContent.match(/\((\d+)\)/);
    const count = m ? m[1] : '0';
    el.textContent = `${dict.wishlist_word} (${count})`;
  });

  // Homepage hero & section headers if present
  const heroEyebrow = document.querySelector('.hero__overlay .eyebrow');
  if (heroEyebrow) heroEyebrow.textContent = dict.hero_eyebrow;
  const heroLines = document.querySelectorAll('.hero__overlay .hero-line__inner');
  if (heroLines[0]) heroLines[0].textContent = dict.hero_title_1;
  if (heroLines[1]) heroLines[1].textContent = dict.hero_title_2;
  const heroDesc = document.querySelector('.hero__desc');
  if (heroDesc) heroDesc.textContent = dict.hero_desc;
  const heroBtn = document.querySelector('.hero__actions .btn');
  if (heroBtn) heroBtn.innerHTML = `${dict.hero_cta} <span class="btn__arrow">→</span>`;
  const heroSec = document.querySelector('.hero__actions .text-link');
  if (heroSec) heroSec.innerHTML = `${dict.hero_secondary} <span class="text-link__arrow">→</span>`;

  // Category & Bestseller section headers
  const catSec = document.querySelector('#categories');
  if (catSec) {
    const eb = catSec.querySelector('.eyebrow');
    const st = catSec.querySelector('.section-title');
    const lk = catSec.querySelector('.section-header .text-link');
    if (eb) eb.textContent = dict.cat_eyebrow;
    if (st) st.textContent = dict.cat_title;
    if (lk) lk.innerHTML = `${dict.all_products} <span class="text-link__arrow">→</span>`;
  }

  const bestSec = document.querySelector('#bestsellers');
  if (bestSec) {
    const eb = bestSec.querySelector('.eyebrow');
    const st = bestSec.querySelector('.section-title');
    const lk = bestSec.querySelector('.section-header .text-link');
    if (eb) eb.textContent = dict.best_eyebrow;
    if (st) st.textContent = dict.best_title;
    if (lk) lk.innerHTML = `${dict.view_all} <span class="text-link__arrow">→</span>`;
  }

  // Product page buttons
  const addBtn = document.getElementById('add-to-cart-btn');
  if (addBtn) addBtn.innerHTML = `${dict.add_to_cart} <span class="btn__arrow">→</span>`;
  const quickBtn = document.getElementById('quick-order-toggle-btn');
  if (quickBtn) quickBtn.textContent = dict.quick_order_btn;
  const sizeHelpBtn = document.getElementById('size-helper-toggle');
  if (sizeHelpBtn) sizeHelpBtn.textContent = dict.size_helper_toggle;
  const sizeCalcBtn = document.getElementById('size-helper-calc');
  if (sizeCalcBtn) sizeCalcBtn.textContent = dict.size_helper_calc;

  const rvSec = document.getElementById('recently-viewed-section');
  if (rvSec) {
    const eb = rvSec.querySelector('.eyebrow');
    const h2 = rvSec.querySelector('h2');
    if (eb) eb.textContent = dict.recently_viewed_eyebrow;
    if (h2) h2.textContent = dict.recently_viewed_title;
  }

  const cartPage = document.querySelector('.cart-page');
  if (cartPage) {
    const eb = cartPage.querySelector('.eyebrow');
    const h1 = cartPage.querySelector('h1');
    if (eb) eb.textContent = dict.cart_eyebrow;
    if (h1) h1.textContent = dict.cart_title;
  }

  const wishPage = document.querySelector('#wishlist-grid');
  if (wishPage) {
    const eb = document.querySelector('.shop-header .eyebrow');
    const h1 = document.querySelector('.shop-header__title');
    if (eb) eb.textContent = dict.wishlist_eyebrow;
    if (h1) h1.textContent = dict.wishlist_title;
  }

  // Explicit [data-i18n] elements
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (dict[k]) el.textContent = dict[k];
  });
}
