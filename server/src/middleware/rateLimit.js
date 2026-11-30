/**
 * rateLimit.js — Simple in-memory rate limiter for auth endpoints
 */

const { AppError } = require('./errorHandler');

/**
 * Create a sliding-window rate limiter middleware
 * @param {{ windowMs: number, maxAttempts: number, message?: string }} options
 */
function createRateLimiter({ windowMs, maxAttempts, message }) {
  const hits = new Map();

  // Periodically prune expired entries to avoid unbounded memory growth
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) {
        hits.delete(key);
      }
    }
  }, windowMs).unref();

  return function rateLimitMiddleware(req, _res, next) {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > maxAttempts) {
      return next(
        new AppError(
          429,
          'RATE_LIMITED',
          message || 'Juda koʻp urinish qilindi. Birozdan soʻng qayta urinib koʻring.'
        )
      );
    }

    return next();
  };
}

module.exports = {
  createRateLimiter
};
