const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

/**
 * Route mapping for Orders
 * POST /api/orders         - Create a new order
 * GET  /api/orders/active  - Check if user has an active pending order
 * GET  /api/orders/:id     - Get order status with remaining time
 */
router.post('/', orderController.createOrder);
router.get('/active', orderController.getActiveOrder);
router.get('/:id', orderController.getOrderStatus);

module.exports = router;
