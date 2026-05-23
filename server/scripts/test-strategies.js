const BatchAverageStrategy = require('../strategies/BatchAverageStrategy');
const FIFOStrategy = require('../strategies/FIFOStrategy');
const WeightedCategoryStrategy = require('../strategies/WeightedCategoryStrategy');
const strategyManager = require('../strategies/StrategyManager');

const mockPool = {
  query: async (sql, params) => {
    if (sql.includes('SELECT AVG')) {
      return { rows: [{ avg_prep_seconds: 1200 }] };
    }
    if (sql.includes('SELECT category')) {
      if (params && params[0] === 1) return { rows: [{ category: 'Beverages' }] };
      if (params && params[0] === 2) return { rows: [{ category: 'Mains' }] };
      return { rows: [] };
    }
    return { rows: [] };
  }
};

async function testStrategies() {
  console.log('🌌 Space Command: Initiating Strategy Unit Tests...\n');

  const kitchenConfig = {
    totalChefs: 3,
    maxOrdersPerChef: 5,
    defaultPrepSeconds: 1800
  };

  const batchAvg = new BatchAverageStrategy();
  const fifo = new FIFOStrategy();
  const weighted = new WeightedCategoryStrategy();

  let failed = false;

  // Test 1: BatchAverageStrategy
  try {
    const res = await batchAvg.calculatePrepTime({
      orderData: { menuId: 5 },
      pendingOrderCount: 4,
      pool: mockPool,
      kitchenConfig
    });
    // avg_prep_seconds is 1200. capacity is 15. pending is 4. waitingBatches is ceil(4/15) = 1. backlogWaitTime = 1200. loadFactor = 4/15. estimated = round(1200 + 1200 + 320) = 2720.
    if (res.estimatedPrepSeconds !== 2720) {
      throw new Error(`Expected 2720, got ${res.estimatedPrepSeconds}`);
    }
    if (res.metadata.batchNumber !== 1) {
      throw new Error(`Expected batchNumber 1, got ${res.metadata.batchNumber}`);
    }
    console.log('🛸 [PASS] BatchAverageStrategy matches historical average and batching rules.');
  } catch (err) {
    console.error('💥 [FAIL] BatchAverageStrategy:', err.message);
    failed = true;
  }

  // Test 2: FIFOStrategy
  try {
    const res = await fifo.calculatePrepTime({
      orderData: { menuId: 5 },
      pendingOrderCount: 5,
      pool: mockPool,
      kitchenConfig
    });
    // base prep is 1800. delay per order is 1800/15 = 120. total delay for 5 orders is 600. estimated should be 2400.
    if (res.estimatedPrepSeconds !== 2400) {
      throw new Error(`Expected 2400, got ${res.estimatedPrepSeconds}`);
    }
    console.log('🛸 [PASS] FIFOStrategy correctly computes cumulative backlog delay.');
  } catch (err) {
    console.error('💥 [FAIL] FIFOStrategy:', err.message);
    failed = true;
  }

  // Test 3: WeightedCategoryStrategy (Beverages)
  try {
    // Category is Beverages (menuId 1) -> weight is 0.4. Base prep is 1800 * 0.4 = 720. pending is 20 -> batch 2. estimated should be 720 * 2 = 1440.
    const res = await weighted.calculatePrepTime({
      orderData: { menuId: 1 },
      pendingOrderCount: 20,
      pool: mockPool,
      kitchenConfig
    });
    if (res.estimatedPrepSeconds !== 1440) {
      throw new Error(`Expected 1440, got ${res.estimatedPrepSeconds}`);
    }
    console.log('🛸 [PASS] WeightedCategoryStrategy correctly applies category weight factors (Beverages).');
  } catch (err) {
    console.error('💥 [FAIL] WeightedCategoryStrategy (Beverages):', err.message);
    failed = true;
  }

  // Test 4: WeightedCategoryStrategy (Mains)
  try {
    // Category is Mains (menuId 2) -> weight is 1.2. Base prep is 1800 * 1.2 = 2160. pending is 0 -> batch 1. estimated should be 2160 * 1 = 2160.
    const res = await weighted.calculatePrepTime({
      orderData: { menuId: 2 },
      pendingOrderCount: 0,
      pool: mockPool,
      kitchenConfig
    });
    if (res.estimatedPrepSeconds !== 2160) {
      throw new Error(`Expected 2160, got ${res.estimatedPrepSeconds}`);
    }
    console.log('🛸 [PASS] WeightedCategoryStrategy correctly applies category weight factors (Mains).');
  } catch (err) {
    console.error('💥 [FAIL] WeightedCategoryStrategy (Mains):', err.message);
    failed = true;
  }

  // Test 5: StrategyManager factory
  try {
    const s1 = strategyManager.getStrategy('fifo');
    if (s1.name !== 'fifo') {
      throw new Error(`Expected strategy name 'fifo', got '${s1.name}'`);
    }
    
    const s2 = strategyManager.getStrategy('non_existent');
    if (s2.name !== 'batch_average') {
      throw new Error(`Expected strategy name 'batch_average' as fallback, got '${s2.name}'`);
    }
    console.log('🛸 [PASS] StrategyManager factory accurately loads algorithms and falls back gracefully.');
  } catch (err) {
    console.error('💥 [FAIL] StrategyManager:', err.message);
    failed = true;
  }

  console.log('\n---');
  if (failed) {
    console.error('❌ Strategy tests completed with failures!');
    process.exit(1);
  } else {
    console.log('🎉 All Strategy Unit Tests passed beautifully!');
    process.exit(0);
  }
}

testStrategies().catch(err => {
  console.error('❌ Test execution failed:', err);
  process.exit(1);
});
