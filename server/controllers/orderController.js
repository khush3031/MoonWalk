const orderService = require('../services/orderService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

// POST /api/orders
async function createOrder(req, res) {
  try {
    const { items, menuId, total_price } = req.body;

    if (!items || !menuId || total_price == null) {
      return sendError(res, 'Missing required fields: items, menuId, total_price', 400);
    }

    const orderData = {
      // TODO: Replace with req.user.id once JWT auth middleware is hooked up
      user_id: 1,
      items,
      // TODO: Pull dynamic address from user profile or request payload
      address: 'Default Address',
      total_price,
      menuId
    };

    const result = await orderService.createOrder(orderData);
    return sendSuccess(res, 'Order created successfully', result, 201);
  } catch (err) {
    console.error('Controller Error in createOrder:', err);
    return sendError(res, 'Failed to create order', 500, err);
  }
}

// GET /api/orders/:id
async function getOrderStatus(req, res) {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return sendError(res, 'Invalid order ID', 400);
    }

    const result = await orderService.getOrderStatus(Number(id));
    if (!result) {
      return sendError(res, 'Order not found', 404);
    }

    return sendSuccess(res, 'Order status retrieved successfully', result);
  } catch (err) {
    console.error('Controller Error in getOrderStatus:', err);
    return sendError(res, 'Failed to retrieve order status', 500, err);
  }
}

// GET /api/orders/active
async function getActiveOrder(req, res) {
  try {
    // TODO: Pull active orders based on req.user.id from auth token
    const result = await orderService.getActiveOrder(1);
    return sendSuccess(res, 'Active order check completed', result);
  } catch (err) {
    console.error('Controller Error in getActiveOrder:', err);
    return sendError(res, 'Failed to check active order', 500, err);
  }
}

module.exports = {
  createOrder,
  getOrderStatus,
  getActiveOrder
};
