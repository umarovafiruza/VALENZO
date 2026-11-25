/**
 * api.js — Central Data & API Layer
 * All pages interact with data ONLY through this module.
 * Currently reads from data/products.json; later seamlessly connects to backend API.
 */

let cachedData = null;

async function loadData() {
  if (cachedData) {
    return cachedData;
  }
  try {
    const res = await fetch('data/products.json');
    if (!res.ok) {
      throw new Error(`Failed to load data: ${res.status}`);
    }
    cachedData = await res.json();
    return cachedData;
  } catch (err) {
    console.error('API Error: Unable to fetch products.json', err);
    return { categories: [], products: [] };
  }
}

/**
 * Get all available categories
 * @returns {Promise<Array>}
 */
export async function getCategories() {
  const data = await loadData();
  return data.categories || [];
}

/**
 * Query products with optional filters, sorting, and pagination
 * @param {Object} params - { category, sort, search, badge, limit, offset }
 * @returns {Promise<{ products: Array, total: number }>}
 */
export async function getProducts(params = {}) {
  const data = await loadData();
  let items = [...(data.products || [])];

  // 1. Filter by category
  if (params.category && params.category !== 'all') {
    items = items.filter(p => p.category === params.category || p.category_name?.toLowerCase() === params.category.toLowerCase());
  }

  // 2. Filter by search query
  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    items = items.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.description.toLowerCase().includes(q)
    );
  }

  // 3. Filter by badge
  if (params.badge) {
    items = items.filter(p => p.badge && p.badge.toLowerCase() === params.badge.toLowerCase());
  }

  // 4. Sorting
  if (params.sort) {
    switch (params.sort) {
      case 'price-asc':
        items.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        items.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        items.sort((a, b) => a.name.localeCompare(b.name, 'uz'));
        break;
      case 'newest':
      default:
        // By default keeps order or prioritizes "Yangi"
        items.sort((a, b) => (b.badge === 'Yangi' ? 1 : 0) - (a.badge === 'Yangi' ? 1 : 0));
        break;
    }
  }

  const total = items.length;

  // 5. Pagination
  if (typeof params.offset === 'number' && typeof params.limit === 'number') {
    items = items.slice(params.offset, params.offset + params.limit);
  } else if (typeof params.limit === 'number') {
    items = items.slice(0, params.limit);
  }

  return { products: items, total };
}

/**
 * Get single product by slug
 * @param {string} slug
 * @returns {Promise<Object|null>}
 */
export async function getProductBySlug(slug) {
  if (!slug) return null;
  const data = await loadData();
  const product = data.products.find(p => p.slug === slug);
  return product || null;
}

/**
 * Get related products within the same category
 * @param {string} currentProductId
 * @param {string} category
 * @param {number} limit
 * @returns {Promise<Array>}
 */
export async function getRelatedProducts(currentProductId, category, limit = 4) {
  const data = await loadData();
  let related = data.products.filter(p => p.category === category && p.id !== currentProductId);
  if (related.length < limit) {
    const others = data.products.filter(p => p.id !== currentProductId && !related.includes(p));
    related = related.concat(others);
  }
  return related.slice(0, limit);
}
