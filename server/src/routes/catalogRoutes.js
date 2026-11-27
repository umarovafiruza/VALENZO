/**
 * catalogRoutes.js — Public Catalog Endpoints
 */

const express = require('express');
const { getCategories, getProducts, getProductBySlug } = require('../controllers/catalogController');

const router = express.Router();

router.get('/categories', getCategories);
router.get('/products', getProducts);
router.get('/products/:slug', getProductBySlug);

module.exports = router;
