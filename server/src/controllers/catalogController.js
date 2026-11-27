/**
 * catalogController.js — Public Catalog API Controllers
 * Uses parameterized SQLite queries and Zod validation.
 */

const { z } = require('zod');
const { getDb } = require('../db/database');
const { AppError } = require('../middleware/errorHandler');

const productsQuerySchema = z.object({
  category: z.string().trim().max(64).optional(),
  search: z.string().trim().max(120).optional(),
  badge: z.string().trim().max(40).optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'name-asc']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).max(1000).optional()
});

/**
 * Attach images and variants arrays to a list of product rows
 */
function hydrateProducts(db, productRows) {
  if (productRows.length === 0) return [];

  const ids = productRows.map(p => p.id);
  const placeholders = ids.map(() => '?').join(',');

  const images = db.prepare(`
    SELECT product_id, url, alt, sort_order
    FROM product_images
    WHERE product_id IN (${placeholders})
    ORDER BY sort_order ASC, id ASC
  `).all(...ids);

  const variants = db.prepare(`
    SELECT id, product_id, size, color_name, color_hex, sku, stock
    FROM variants
    WHERE product_id IN (${placeholders})
    ORDER BY id ASC
  `).all(...ids);

  const imagesByProduct = new Map();
  images.forEach(img => {
    if (!imagesByProduct.has(img.product_id)) imagesByProduct.set(img.product_id, []);
    imagesByProduct.get(img.product_id).push(img.url);
  });

  const variantsByProduct = new Map();
  variants.forEach(v => {
    if (!variantsByProduct.has(v.product_id)) variantsByProduct.set(v.product_id, []);
    variantsByProduct.get(v.product_id).push({
      id: v.id,
      size: v.size,
      color_name: v.color_name,
      color_hex: v.color_hex,
      sku: v.sku,
      stock: v.stock
    });
  });

  return productRows.map(row => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    details: row.details,
    category: row.category_id,
    category_name: row.category_name,
    price: row.price,
    compare_price: row.compare_price,
    badge: row.badge,
    images: imagesByProduct.get(row.id) || [],
    variants: variantsByProduct.get(row.id) || []
  }));
}

/**
 * GET /api/categories
 */
function getCategories(req, res) {
  const db = getDb();
  const categories = db.prepare(`
    SELECT id, slug, name, description, image, sort_order
    FROM categories
    ORDER BY sort_order ASC, name ASC
  `).all();

  res.json({
    ok: true,
    data: { categories }
  });
}

/**
 * GET /api/products
 */
function getProducts(req, res) {
  const query = productsQuerySchema.parse(req.query);
  const db = getDb();

  const whereClauses = ['p.is_active = 1'];
  const params = [];

  if (query.category && query.category !== 'all') {
    whereClauses.push('(p.category_id = ? OR LOWER(c.name) = LOWER(?))');
    params.push(query.category, query.category);
  }

  if (query.search) {
    const pattern = `%${query.search.toLowerCase()}%`;
    whereClauses.push('(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ?)');
    params.push(pattern, pattern);
  }

  if (query.badge) {
    whereClauses.push('LOWER(p.badge) = LOWER(?)');
    params.push(query.badge);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  let orderSql = 'ORDER BY p.rowid ASC';
  switch (query.sort) {
    case 'price-asc':
      orderSql = 'ORDER BY p.price ASC, p.rowid ASC';
      break;
    case 'price-desc':
      orderSql = 'ORDER BY p.price DESC, p.rowid ASC';
      break;
    case 'name-asc':
      orderSql = 'ORDER BY p.name COLLATE NOCASE ASC';
      break;
    case 'newest':
      orderSql = "ORDER BY CASE WHEN p.badge = 'Yangi' THEN 0 ELSE 1 END ASC, p.rowid ASC";
      break;
    default:
      break;
  }

  const totalRow = db.prepare(`
    SELECT COUNT(*) AS total
    FROM products p
    JOIN categories c ON c.id = p.category_id
    ${whereSql}
  `).get(...params);

  const total = totalRow ? totalRow.total : 0;

  let limitSql = '';
  const dataParams = [...params];
  if (typeof query.limit === 'number') {
    limitSql = 'LIMIT ? OFFSET ?';
    dataParams.push(query.limit, query.offset || 0);
  }

  const rows = db.prepare(`
    SELECT p.*, c.name AS category_name
    FROM products p
    JOIN categories c ON c.id = p.category_id
    ${whereSql}
    ${orderSql}
    ${limitSql}
  `).all(...dataParams);

  const products = hydrateProducts(db, rows);

  res.json({
    ok: true,
    data: { products, total }
  });
}

/**
 * GET /api/products/:slug
 */
function getProductBySlug(req, res) {
  const slug = String(req.params.slug || '').trim();
  if (!slug) {
    throw new AppError(400, 'BAD_REQUEST', 'Mahsulot slugi koʻrsatilmagan.');
  }

  const db = getDb();
  const row = db.prepare(`
    SELECT p.*, c.name AS category_name
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.slug = ? AND p.is_active = 1
  `).get(slug);

  if (!row) {
    throw new AppError(404, 'NOT_FOUND', 'Mahsulot topilmadi.');
  }

  const [product] = hydrateProducts(db, [row]);

  // Fetch up to 4 related products (prioritizing same category)
  const relatedRows = db.prepare(`
    SELECT p.*, c.name AS category_name
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.is_active = 1 AND p.id != ?
    ORDER BY CASE WHEN p.category_id = ? THEN 0 ELSE 1 END ASC, p.rowid ASC
    LIMIT 4
  `).all(row.id, row.category_id);

  const related = hydrateProducts(db, relatedRows);

  res.json({
    ok: true,
    data: { product, related }
  });
}

module.exports = {
  getCategories,
  getProducts,
  getProductBySlug
};
