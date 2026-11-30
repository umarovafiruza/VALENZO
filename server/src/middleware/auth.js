/**
 * auth.js — Authentication and authorization middleware
 * Attaches req.user from httpOnly session cookie and guards protected routes.
 */

const { getDb } = require('../db/database');
const { AppError } = require('./errorHandler');
const { COOKIE_NAME, parseCookies, verifySessionToken, clearAuthCookie } = require('../utils/authToken');

/**
 * Middleware that reads the session cookie and attaches req.user (without password_hash)
 */
function attachUser(req, res, next) {
  req.user = null;
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token) {
    return next();
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    clearAuthCookie(res);
    return next();
  }

  const db = getDb();
  const user = db
    .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
    .get(payload.sub);

  if (!user) {
    clearAuthCookie(res);
    return next();
  }

  req.user = user;
  return next();
}

/**
 * Require authenticated user
 */
function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Davom etish uchun tizimga kiring.'));
  }
  return next();
}

/**
 * Require authenticated admin user
 */
function requireAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Davom etish uchun tizimga kiring.'));
  }
  if (req.user.role !== 'admin') {
    return next(new AppError(403, 'FORBIDDEN', 'Bu boʻlimga kirish huquqingiz yoʻq.'));
  }
  return next();
}

module.exports = {
  attachUser,
  requireAuth,
  requireAdmin
};
