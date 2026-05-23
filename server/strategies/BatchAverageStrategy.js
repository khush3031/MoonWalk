class BatchAverageStrategy {
  constructor() {
    this.name = 'batch_average';
  }

  /**
   * Calculates preparation time using historical averages per item and batch clustering.
   * @param {Object} params
   * @param {Object} params.orderData - { menuId, items, ... }
   * @param {number} params.pendingOrderCount - Total pending orders in the kitchen
   * @param {Object} params.pool - pg connection pool
   * @param {Object} params.kitchenConfig - { totalChefs, maxOrdersPerChef, defaultPrepSeconds }
   * @returns {Promise<{ estimatedPrepSeconds: number, metadata: Object }>}
   */
  async calculatePrepTime({ orderData, pendingOrderCount, pool, kitchenConfig }) {
    // 1. Compute average historical prep time for this menu item
    const avgTimeQuery = `
        SELECT AVG(
            EXTRACT(EPOCH FROM (ordPrepTime - created_at))
        ) AS avg_prep_seconds
        FROM orders
        WHERE menuId = $1
        AND ordPrepTime IS NOT NULL
    `;
    
    const avgResult = await pool.query(avgTimeQuery, [orderData.menuId]);
    const avgPrepSeconds = Number(avgResult.rows[0].avg_prep_seconds) || kitchenConfig.defaultPrepSeconds;
    // 2. Batch-based estimated prep time
    const kitchenCapacity = kitchenConfig.totalChefs * kitchenConfig.maxOrdersPerChef;
    const waitingBatches  = Math.ceil(pendingOrderCount / kitchenCapacity);
    const currentBatchLoad = pendingOrderCount % kitchenCapacity;
    const backlogWaitTime = waitingBatches * avgPrepSeconds;
    const loadFactor = currentBatchLoad / kitchenCapacity;
    const estimatedPrepSeconds = Math.round(backlogWaitTime + avgPrepSeconds + (avgPrepSeconds * loadFactor));

    return {
      estimatedPrepSeconds,
      metadata: {
        avgPrepSeconds,
        kitchenCapacity,
        batchNumber: waitingBatches,
      }
    };
  }
}

module.exports = BatchAverageStrategy;
