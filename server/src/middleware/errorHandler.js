/**
 * errorHandler.js — Central Express error handling & AppError class
 * Never leaks stack traces or internal database errors to clients.
 */

const { ZodError } = require('zod');

class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function notFoundApiHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Soʻralgan API manzili topilmadi.'
    }
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Soʻrov parametrlari notoʻgʻri kiritilgan.',
        details: err.issues.map(i => ({ path: i.path.join('.'), message: i.message }))
      }
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: {
        code: err.code,
        message: err.message
      }
    });
  }

  console.error('[Server Error]', err);

  return res.status(500).json({
    ok: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Serverda kutilmagan xatolik yuz berdi. Birozdan soʻng qayta urinib koʻring.'
    }
  });
}

module.exports = {
  AppError,
  notFoundApiHandler,
  errorHandler
};
