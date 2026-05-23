class WeightedCategoryStrategy {
  constructor() {
    this.name = 'weighted_category';
  }

  /**
   * Calculates preparation time by applying category weights to default baseline times.
   * @param {Object} params
   * @param {Object} params.orderData - { menuId, items, ... }
   * @param {number} params.pendingOrderCount - Total pending orders in the kitchen
   * @param {Object} params.pool - pg connection pool
   * @param {Object} params.kitchenConfig - { totalChefs, maxOrdersPerChef, defaultPrepSeconds }
   * @returns {Promise<{ estimatedPrepSeconds: number, metadata: Object }>}
   */
  async calculatePrepTime({ orderData, pendingOrderCount, pool, kitchenConfig }) {
    // 1. Fetch category of menu item
    let category = 'Mains';
    const menuQuery = 'SELECT category FROM menu_items WHERE id = $1';
    const menuResult = await pool.query(menuQuery, [orderData.menuId]);
    if (menuResult.rows.length > 0) {
      category = menuResult.rows[0].category;
    }

    // 2. Determine category weight
    let weight = 1.0;
    switch (category?.toLowerCase()) {
      case 'beverages':
        weight = 0.4; // super fast
        break;
      case 'desserts':
        weight = 0.6; // fast
        break;
      case 'starters':
        weight = 0.8; // medium
        break;
      case 'mains':
      default:
        weight = 1.2; // slow
        break;
    }

    const basePrepSeconds = Math.round(kitchenConfig.defaultPrepSeconds * weight);
    const kitchenCapacity = kitchenConfig.totalChefs * kitchenConfig.maxOrdersPerChef;
    const batchNumber = Math.ceil((pendingOrderCount + 1) / kitchenCapacity);
    const estimatedPrepSeconds = Math.round(basePrepSeconds * batchNumber);

    return {
      estimatedPrepSeconds,
      metadata: {
        category,
        weight,
        basePrepSeconds,
        kitchenCapacity,
        batchNumber
      }
    };
  }
}

module.exports = WeightedCategoryStrategy;
