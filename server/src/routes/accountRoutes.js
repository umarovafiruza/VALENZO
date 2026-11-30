/**
 * accountRoutes.js — Protected user account routes
 */

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  getProfile,
  updateProfile,
  changePassword,
  listAddresses,
  createAddress,
  deleteAddress
} = require('../controllers/accountController');

const router = express.Router();

router.use(requireAuth);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/password', changePassword);

router.get('/addresses', listAddresses);
router.post('/addresses', createAddress);
router.delete('/addresses/:id', deleteAddress);

module.exports = router;
