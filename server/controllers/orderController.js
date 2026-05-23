const orderService = require('../services/orderService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Controller handler for creating a new order.
 * Expects body: { items, menuId, total_price }
 * user_id and address are hardcoded until auth is implemented.
 */
async function createOrder(req, res) {
  try {
    const { items, menuId, total_price } = req.body;

    // Validate required fields
    if (!items || !menuId || total_price == null) {
      return sendError(res, 'Missing required fields: items, menuId, total_price', 400);
    }

    const orderData = {
      user_id: 1,                   // Hardcoded until auth is implemented
      items,
      address: 'Default Address',   // Hardcoded until auth is implemented
      total_price,
      menuId
    };

    const result = await orderService.createOrder(orderData);

    return sendSuccess(res, 'Order created successfully', result, 201);
  } catch (err) {
    console.error('❌ Controller Error in createOrder:', err);
    return sendError(res, 'Failed to create order', 500, err);
  }
}

/**
 * Controller handler for fetching order status.
 * Returns the order with live remaining seconds until ready.
 */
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
    console.error('❌ Controller Error in getOrderStatus:', err);
    return sendError(res, 'Failed to retrieve order status', 500, err);
  }
}

/**
 * Controller handler for checking if the user has an active pending order.
 * Returns the active order with remaining seconds, or null if none.
 */
async function getActiveOrder(req, res) {
  try {
    // Hardcoded user_id = 1 until auth is implemented
    const result = await orderService.getActiveOrder(1);

    return sendSuccess(res, 'Active order check completed', result);
  } catch (err) {
    console.error('❌ Controller Error in getActiveOrder:', err);
    return sendError(res, 'Failed to check active order', 500, err);
  }
}

module.exports = {
  createOrder,
  getOrderStatus,
  getActiveOrder
};
