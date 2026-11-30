/**
 * authController.js — User registration, login, logout, and session check
 */

const bcrypt = require('bcrypt');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { AppError } = require('../middleware/errorHandler');
const { signSessionToken, setAuthCookie, clearAuthCookie } = require('../utils/authToken');

const BCRYPT_ROUNDS = 10;

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Ismingizni kiriting.' })
    .trim()
    .min(2, 'Ism kamida 2 ta belgidan iborat boʻlishi kerak.')
    .max(80, 'Ism juda uzun.'),
  email: z
    .string({ required_error: 'Email manzilini kiriting.' })
    .trim()
    .toLowerCase()
    .email('Toʻgʻri email manzilini kiriting.'),
  phone: z
    .string()
    .trim()
    .max(25, 'Telefon raqami notoʻgʻri.')
    .optional()
    .or(z.literal('')),
  password: z
    .string({ required_error: 'Parolni kiriting.' })
    .min(6, 'Parol kamida 6 ta belgidan iborat boʻlishi kerak.')
    .max(100, 'Parol juda uzun.')
});

const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email manzilini kiriting.' })
    .trim()
    .toLowerCase()
    .email('Toʻgʻri email manzilini kiriting.'),
  password: z
    .string({ required_error: 'Parolni kiriting.' })
    .min(1, 'Parolni kiriting.')
});

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    created_at: row.created_at
  };
}

/**
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const parsed = registerSchema.parse(req.body);
    const db = getDb();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(parsed.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'Bu email manzili bilan hisob allaqachon mavjud.');
    }

    const passwordHash = await bcrypt.hash(parsed.password, BCRYPT_ROUNDS);
    const result = db
      .prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)')
      .run(parsed.name, parsed.email, parsed.phone || null, passwordHash, 'customer');

    const user = db
      .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    const token = signSessionToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      ok: true,
      data: {
        user: sanitizeUser(user)
      }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);
    const db = getDb();

    const userRow = db
      .prepare('SELECT id, name, email, phone, password_hash, role, created_at FROM users WHERE email = ?')
      .get(parsed.email);

    if (!userRow) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email yoki parol notoʻgʻri.');
    }

    const isMatch = await bcrypt.compare(parsed.password, userRow.password_hash);
    if (!isMatch) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email yoki parol notoʻgʻri.');
    }

    const token = signSessionToken(userRow);
    setAuthCookie(res, token);

    return res.json({
      ok: true,
      data: {
        user: sanitizeUser(userRow)
      }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/logout
 */
function logout(_req, res) {
  clearAuthCookie(res);
  return res.json({
    ok: true,
    data: {
      message: 'Tizimdan muvaffaqiyatli chiqdingiz.'
    }
  });
}

/**
 * GET /api/auth/me
 * Returns current authenticated user or null
 */
function me(req, res) {
  return res.json({
    ok: true,
    data: {
      user: req.user ? sanitizeUser(req.user) : null
    }
  });
}

module.exports = {
  register,
  login,
  logout,
  me
};
