/**
 * seed.js — Database Seed Script
 * Migrates categories, products, images, and variants from client/data/products.json
 * into SQLite, sets initial store settings, and creates the initial admin user from .env.
 */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { runMigrations } = require('./schema');

const PRODUCTS_JSON_PATH = path.resolve(__dirname, '../../../client/data/products.json');

async function seedDatabase({ onlyIfEmpty = false } = {}) {
  const db = runMigrations();

  if (onlyIfEmpty) {
    const countRow = db.prepare('SELECT COUNT(*) AS count FROM categories').get();
    if (countRow && countRow.count > 0) {
      return { skipped: true };
    }
  }

  if (!fs.existsSync(PRODUCTS_JSON_PATH)) {
    throw new Error(`products.json not found at ${PRODUCTS_JSON_PATH}`);
  }

  const rawData = JSON.parse(fs.readFileSync(PRODUCTS_JSON_PATH, 'utf8'));
  const categories = rawData.categories || [];
  const products = rawData.products || [];

  const insertCategory = db.prepare(`
    INSERT INTO categories (id, slug, name, description, image, sort_order)
    VALUES (@id, @slug, @name, @description, @image, @sort_order)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      name = excluded.name,
      description = excluded.description,
      sort_order = excluded.sort_order
  `);

  const insertProduct = db.prepare(`
    INSERT INTO products (id, slug, name, description, details, category_id, price, compare_price, badge, is_active)
    VALUES (@id, @slug, @name, @description, @details, @category_id, @price, @compare_price, @badge, 1)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      name = excluded.name,
      description = excluded.description,
      details = excluded.details,
      category_id = excluded.category_id,
      price = excluded.price,
      compare_price = excluded.compare_price,
      badge = excluded.badge
  `);

  const countImages = db.prepare('SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?');
  const insertImage = db.prepare(`
    INSERT INTO product_images (product_id, url, alt, sort_order)
    VALUES (?, ?, ?, ?)
  `);

  const insertVariant = db.prepare(`
    INSERT INTO variants (id, product_id, size, color_name, color_hex, sku, stock)
    VALUES (@id, @product_id, @size, @color_name, @color_hex, @sku, @stock)
    ON CONFLICT(id) DO UPDATE SET
      size = excluded.size,
      color_name = excluded.color_name,
      color_hex = excluded.color_hex,
      stock = excluded.stock
  `);

  const insertSetting = db.prepare(`
    INSERT INTO settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO NOTHING
  `);

  const seedTransaction = db.transaction(() => {
    categories.forEach((cat, idx) => {
      insertCategory.run({
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        description: cat.description || '',
        image: cat.image || null,
        sort_order: idx + 1
      });
    });

    products.forEach((prod) => {
      insertProduct.run({
        id: prod.id,
        slug: prod.slug,
        name: prod.name,
        description: prod.description || '',
        details: prod.details || '',
        category_id: prod.category,
        price: Number(prod.price) || 0,
        compare_price: prod.compare_price ? Number(prod.compare_price) : null,
        badge: prod.badge || null
      });

      const existingImgCount = countImages.get(prod.id).count;
      if (existingImgCount === 0 && Array.isArray(prod.images)) {
        prod.images.forEach((url, imgIdx) => {
          insertImage.run(prod.id, url, prod.name, imgIdx + 1);
        });
      }

      if (Array.isArray(prod.variants)) {
        prod.variants.forEach((v) => {
          insertVariant.run({
            id: v.id,
            product_id: prod.id,
            size: v.size,
            color_name: v.color_name,
            color_hex: v.color_hex,
            sku: v.sku || `${prod.id}-${v.size}`.toUpperCase(),
            stock: Number(v.stock) || 0
          });
        });
      }
    });

    const defaults = [
      ['brand_name', 'VALENZO'],
      ['currency', 'UZS'],
      ['shipping_flat', '30000'],
      ['free_shipping_threshold', '1000000'],
      ['contact_phone', '+998 90 331 02 39']
    ];
    defaults.forEach(([k, v]) => insertSetting.run(k, v));
  });

  seedTransaction();

  // Create initial admin account if missing
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@valenzo.uz';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ValenzoAdmin2026!';
  const adminName = process.env.ADMIN_NAME || 'VALENZO Admin';
  const adminPhone = process.env.ADMIN_PHONE || '+998903310239';

  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    const hash = await bcrypt.hash(adminPassword, 10);
    db.prepare(`
      INSERT INTO users (name, email, phone, password_hash, role)
      VALUES (?, ?, ?, ?, 'admin')
    `).run(adminName, adminEmail, adminPhone, hash);
  }

  return {
    skipped: false,
    categories: categories.length,
    products: products.length
  };
}

if (require.main === module) {
  seedDatabase({ onlyIfEmpty: false })
    .then((result) => {
      console.log('Seed completed:', result);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
