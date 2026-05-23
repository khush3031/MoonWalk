const BatchAverageStrategy = require('./BatchAverageStrategy');
const FIFOStrategy = require('./FIFOStrategy');
const WeightedCategoryStrategy = require('./WeightedCategoryStrategy');

class StrategyManager {
  constructor() {
    this.strategies = {
      'batch_average': new BatchAverageStrategy(),
      'fifo': new FIFOStrategy(),
      'weighted_category': new WeightedCategoryStrategy()
    };
  }

  /**
   * Retrieves the strategy by name.
   * Falls back to 'batch_average' if the requested strategy doesn't exist.
   * @param {string} name
   * @returns {Object} Strategy instance
   */
  getStrategy(name) {
    const cleanName = String(name).toLowerCase();
    const strategy = this.strategies[cleanName];
    if (!strategy) {
      console.warn(`⚠️ Warning: Strategy "${name}" not found. Falling back to "batch_average".`);
      return this.strategies['batch_average'];
    }
    return strategy;
  }
}

module.exports = new StrategyManager();
