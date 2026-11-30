/**
 * authRoutes.js — Authentication API routes
 */

const express = require('express');
const { register, login, logout, me } = require('../controllers/authController');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 10,
  message: 'Kirish urinishlari soni oshib ketdi. 15 daqiqadan soʻng qayta urinib koʻring.'
});

router.post('/register', register);
router.post('/login', loginRateLimiter, login);
router.post('/logout', logout);
router.get('/me', me);

module.exports = router;
