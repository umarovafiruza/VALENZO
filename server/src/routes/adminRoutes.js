/**
 * adminRoutes.js — Protected admin API routes
 */

const express = require('express');
const multer = require('multer');
const { requireAdmin } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const admin = require('../controllers/adminController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new AppError(400, 'INVALID_FILE_TYPE', 'Faqat JPG, PNG yoki WebP rasmlar ruxsat etiladi.'));
    }
    return cb(null, true);
  }
});

router.use(requireAdmin);

router.get('/dashboard', admin.getDashboard);
router.post('/upload', upload.single('image'), admin.uploadImage);

router.get('/products', admin.listProducts);
router.get('/products/:id', admin.getProduct);
router.post('/products', admin.createProduct);
router.put('/products/:id', admin.updateProduct);
router.patch('/products/:id/toggle', admin.toggleProductActive);
router.delete('/products/:id', admin.deleteProduct);

router.get('/categories', admin.listCategories);
router.post('/categories', admin.createCategory);
router.put('/categories/:id', admin.updateCategory);
router.delete('/categories/:id', admin.deleteCategory);

router.get('/orders', admin.listOrders);
router.get('/orders/:id', admin.getOrderDetail);
router.put('/orders/:id', admin.updateOrder);

router.get('/customers', admin.listCustomers);

router.get('/settings', admin.getSettings);
router.put('/settings', admin.updateSettings);
router.post('/telegram/test', admin.testTelegramNotification);

module.exports = router;
