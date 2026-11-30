/**
 * accountController.js — Authenticated user profile, password, and saved addresses
 */

const bcrypt = require('bcrypt');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { AppError } = require('../middleware/errorHandler');

const BCRYPT_ROUNDS = 10;

const updateProfileSchema = z.object({
  name: z
    .string({ required_error: 'Ismingizni kiriting.' })
    .trim()
    .min(2, 'Ism kamida 2 ta belgidan iborat boʻlishi kerak.')
    .max(80, 'Ism juda uzun.'),
  phone: z
    .string()
    .trim()
    .max(25, 'Telefon raqami notoʻgʻri.')
    .optional()
    .or(z.literal(''))
});

const changePasswordSchema = z.object({
  current_password: z
    .string({ required_error: 'Joriy parolni kiriting.' })
    .min(1, 'Joriy parolni kiriting.'),
  new_password: z
    .string({ required_error: 'Yangi parolni kiriting.' })
    .min(6, 'Yangi parol kamida 6 ta belgidan iborat boʻlishi kerak.')
    .max(100, 'Parol juda uzun.')
});

const addressSchema = z.object({
  label: z.string().trim().max(40, 'Yorliq juda uzun.').optional().or(z.literal('')),
  city: z
    .string({ required_error: 'Shaharni kiriting.' })
    .trim()
    .min(2, 'Shahar nomi kamida 2 ta belgi boʻlishi kerak.')
    .max(60, 'Shahar nomi juda uzun.'),
  street: z
    .string({ required_error: 'Manzilni kiriting.' })
    .trim()
    .min(4, 'Manzil kamida 4 ta belgidan iborat boʻlishi kerak.')
    .max(160, 'Manzil juda uzun.'),
  details: z.string().trim().max(160, 'Qoʻshimcha maʼlumot juda uzun.').optional().or(z.literal('')),
  phone: z.string().trim().max(25, 'Telefon raqami notoʻgʻri.').optional().or(z.literal(''))
});

/**
 * GET /api/account/profile
 */
function getProfile(req, res) {
  const db = getDb();
  const addresses = db
    .prepare('SELECT id, label, city, street, details, phone FROM addresses WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);

  return res.json({
    ok: true,
    data: {
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone || '',
        role: req.user.role,
        created_at: req.user.created_at
      },
      addresses
    }
  });
}

/**
 * PUT /api/account/profile
 */
function updateProfile(req, res, next) {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const db = getDb();

    db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
      parsed.name,
      parsed.phone || null,
      req.user.id
    );

    const updated = db
      .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
      .get(req.user.id);

    return res.json({
      ok: true,
      data: {
        user: {
          ...updated,
          phone: updated.phone || ''
        }
      }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/account/password
 */
async function changePassword(req, res, next) {
  try {
    const parsed = changePasswordSchema.parse(req.body);
    const db = getDb();

    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!row) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Foydalanuvchi topilmadi.');
    }

    const isValid = await bcrypt.compare(parsed.current_password, row.password_hash);
    if (!isValid) {
      throw new AppError(400, 'INVALID_PASSWORD', 'Joriy parol notoʻgʻri.');
    }

    const newHash = await bcrypt.hash(parsed.new_password, BCRYPT_ROUNDS);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user.id);

    return res.json({
      ok: true,
      data: {
        message: 'Parol muvaffaqiyatli yangilandi.'
      }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/account/addresses
 */
function listAddresses(req, res) {
  const db = getDb();
  const addresses = db
    .prepare('SELECT id, label, city, street, details, phone FROM addresses WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);

  return res.json({
    ok: true,
    data: { addresses }
  });
}

/**
 * POST /api/account/addresses
 */
function createAddress(req, res, next) {
  try {
    const parsed = addressSchema.parse(req.body);
    const db = getDb();

    const result = db
      .prepare('INSERT INTO addresses (user_id, label, city, street, details, phone) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        req.user.id,
        parsed.label || 'Uy',
        parsed.city,
        parsed.street,
        parsed.details || null,
        parsed.phone || null
      );

    const address = db
      .prepare('SELECT id, label, city, street, details, phone FROM addresses WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json({
      ok: true,
      data: { address }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/account/addresses/:id
 */
function deleteAddress(req, res, next) {
  try {
    const addressId = Number(req.params.id);
    if (!Number.isInteger(addressId) || addressId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'Manzil identifikatori notoʻgʻri.');
    }

    const db = getDb();
    const result = db
      .prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?')
      .run(addressId, req.user.id);

    if (result.changes === 0) {
      throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Manzil topilmadi.');
    }

    return res.json({
      ok: true,
      data: { deletedId: addressId }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  listAddresses,
  createAddress,
  deleteAddress
};
