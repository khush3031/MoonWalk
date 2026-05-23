const orderModel = require('../models/orderModel');
const { ORDER_STATUS } = require('../config/constant');

/**
 * Service to create a new order.
 * Delegates to orderModel.createOrder and computes remaining seconds.
 * @param {Object} orderData - { user_id, items, address, total_price, menuId }
 * @returns {Object} - The created order with remainingSeconds and algorithm info.
 */
async function createOrder(orderData) {
  const result = await orderModel.createOrder(orderData);

  const now = new Date();
  const readyTime = new Date(result.estimatedReadyTime);
  const remainingSeconds = Math.max(0, Math.round((readyTime - now) / 1000));

  return {
    order: result.order,
    remainingSeconds,
    estimatedReadyTime: result.estimatedReadyTime,
    estimatedPrepSeconds: result.estimatedPrepSeconds,
    algorithm: result.algorithm
  };
}

/**
 * Service to get the current status of an order.
 * Fetches from the database and computes live remaining seconds.
 * @param {number} orderId - The order ID.
 * @returns {Object|null} - Order data with remainingSeconds, or null if not found.
 */
async function getOrderStatus(orderId) {
  let order = await orderModel.getOrderById(orderId);
  if (!order) return null;

  // If order is already completed, remaining is 0
  if (order.status === ORDER_STATUS.COMPLETED) {
    return {
      order,
      remainingSeconds: 0
    };
  }

  const now = new Date();
  const readyTime = new Date(order.ordpreptime);

  if (readyTime <= now) {
    // Order has expired. Try to complete it immediately.
    const completedOrder = await orderModel.completeOrderById(orderId);
    if (completedOrder) {
      order = completedOrder;
      // Log event
      await orderModel.logOrderEvent(order.id, 'completed', {
        algorithm: order.algorithm,
        estimatedSeconds: order.estimated_prep_seconds,
        elapsedSeconds: order.time_elapsed_seconds,
        status: ORDER_STATUS.COMPLETED,
        metadata: {
          estimatedVsActual: order.estimated_prep_seconds - order.time_elapsed_seconds,
          triggeredBy: 'get_order_status'
        }
      });
    }
  }

  const updatedNow = new Date();
  const updatedReadyTime = new Date(order.ordpreptime);
  const remainingSeconds = Math.max(0, Math.round((updatedReadyTime - updatedNow) / 1000));

  return {
    order,
    remainingSeconds
  };
}

/**
 * Service to check if a user has active (pending & not yet ready) orders.
 * @param {number} userId - The user ID.
 * @returns {Array} - List of active orders each with remainingSeconds.
 */
async function getActiveOrder(userId) {
  const orders = await orderModel.getActiveOrder(userId);
  if (!orders || orders.length === 0) return [];

  const now = new Date();
  return orders.map(order => {
    const readyTime = new Date(order.ordpreptime);
    const remainingSeconds = Math.max(0, Math.round((readyTime - now) / 1000));
    return { order, remainingSeconds };
  });
}

/**
 * Run the order completion cycle.
 * Finds all pending orders whose prep time has elapsed,
 * marks them as 'completed', and logs a 'completed' event for each.
 *
 * This is called periodically by the server's completion checker.
 * @returns {number} - Number of orders that were completed in this cycle.
 */
async function runCompletionCycle() {
  try {
    const completedOrders = await orderModel.completeExpiredOrders();

    // Log a 'completed' event for each order that just finished
    for (const order of completedOrders) {
      await orderModel.logOrderEvent(order.id, 'completed', {
        algorithm: order.algorithm,
        estimatedSeconds: order.estimated_prep_seconds,
        elapsedSeconds: order.time_elapsed_seconds,
        status: ORDER_STATUS.COMPLETED,
        metadata: {
          estimatedVsActual: order.estimated_prep_seconds - order.time_elapsed_seconds
        }
      });
    }

    if (completedOrders.length > 0) {
      console.log(`✅ Completion cycle: ${completedOrders.length} order(s) marked as completed`);
    }

    return completedOrders.length;
  } catch (error) {
    console.error('❌ Error in completion cycle:', error.stack);
    return 0;
  }
}

module.exports = {
  createOrder,
  getOrderStatus,
  getActiveOrder,
  runCompletionCycle
};
