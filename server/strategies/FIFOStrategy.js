class FIFOStrategy {
  constructor() {
    this.name = 'fifo';
  }

  /**
   * Calculates preparation time using FIFO queue delay.
   * @param {Object} params
   * @param {Object} params.orderData - { menuId, items, ... }
   * @param {number} params.pendingOrderCount - Total pending orders in the kitchen
   * @param {Object} params.pool - pg connection pool
   * @param {Object} params.kitchenConfig - { totalChefs, maxOrdersPerChef, defaultPrepSeconds }
   * @returns {Promise<{ estimatedPrepSeconds: number, metadata: Object }>}
   */
  async calculatePrepTime({ orderData, pendingOrderCount, pool, kitchenConfig }) {
    const basePrepSeconds = kitchenConfig.defaultPrepSeconds;
    const kitchenCapacity = kitchenConfig.totalChefs * kitchenConfig.maxOrdersPerChef;

    // Proportional delay per order in the queue
    const delayPerOrder = Math.round(basePrepSeconds / kitchenCapacity);
    const totalQueueDelay = pendingOrderCount * delayPerOrder;

    const estimatedPrepSeconds = basePrepSeconds + totalQueueDelay;

    return {
      estimatedPrepSeconds,
      metadata: {
        basePrepSeconds,
        kitchenCapacity,
        delayPerOrder,
        totalQueueDelay
      }
    };
  }
}

module.exports = FIFOStrategy;
