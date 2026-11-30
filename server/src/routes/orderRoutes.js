/**
 * orderRoutes.js — Order creation (guest/user) and authenticated order history
 */

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { createOrder, getMyOrders, getOrderById } = require('../controllers/orderController');

const router = express.Router();

router.post('/', createOrder);
router.get('/mine', requireAuth, getMyOrders);
router.get('/:id', requireAuth, getOrderById);

module.exports = router;
