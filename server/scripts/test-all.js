const BatchAverageStrategy = require('../strategies/BatchAverageStrategy');
const FIFOStrategy = require('../strategies/FIFOStrategy');
const WeightedCategoryStrategy = require('../strategies/WeightedCategoryStrategy');
const strategyManager = require('../strategies/StrategyManager');
const orderService = require('../services/orderService');
const orderModel = require('../models/orderModel');
const { ORDER_STATUS } = require('../config/constant');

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

async function runTests() {
  console.log('🌌 Moonwalk Space Station: Initiating Complete Test Suite...\n');

  const kitchenConfig = {
    totalChefs: 3,
    maxOrdersPerChef: 5,
    defaultPrepSeconds: 1800
  };

  const batchAvg = new BatchAverageStrategy();
  const fifo = new FIFOStrategy();
  const weighted = new WeightedCategoryStrategy();

  let failed = false;

  const assert = (condition, message) => {
    if (!condition) {
      throw new Error(message);
    }
  };

  // ==========================================
  // UNIT TESTS: STRATEGIES
  // ==========================================
  
  console.log('🧪 Testing Strategies...');

  // Test 1: BatchAverageStrategy
  try {
    const res = await batchAvg.calculatePrepTime({
      orderData: { menuId: 5 },
      pendingOrderCount: 4,
      pool: mockPool,
      kitchenConfig
    });
    assert(res.estimatedPrepSeconds === 2720, `Expected 2720, got ${res.estimatedPrepSeconds}`);
    assert(res.metadata.batchNumber === 1, `Expected batchNumber 1, got ${res.metadata.batchNumber}`);
    console.log('   🛸 [PASS] BatchAverageStrategy math checks.');
  } catch (err) {
    console.error('   💥 [FAIL] BatchAverageStrategy:', err.message);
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
    assert(res.estimatedPrepSeconds === 2400, `Expected 2400, got ${res.estimatedPrepSeconds}`);
    console.log('   🛸 [PASS] FIFOStrategy backlog queuing math.');
  } catch (err) {
    console.error('   💥 [FAIL] FIFOStrategy:', err.message);
    failed = true;
  }

  // Test 3: WeightedCategoryStrategy (Beverages)
  try {
    const res = await weighted.calculatePrepTime({
      orderData: { menuId: 1 },
      pendingOrderCount: 20,
      pool: mockPool,
      kitchenConfig
    });
    assert(res.estimatedPrepSeconds === 1440, `Expected 1440, got ${res.estimatedPrepSeconds}`);
    console.log('   🛸 [PASS] WeightedCategoryStrategy weight application (Beverages).');
  } catch (err) {
    console.error('   💥 [FAIL] WeightedCategoryStrategy (Beverages):', err.message);
    failed = true;
  }

  // Test 4: StrategyManager factory
  try {
    const s1 = strategyManager.getStrategy('fifo');
    assert(s1.name === 'fifo', `Expected 'fifo', got '${s1.name}'`);
    const s2 = strategyManager.getStrategy('non_existent');
    assert(s2.name === 'batch_average', `Expected default 'batch_average', got '${s2.name}'`);
    console.log('   🛸 [PASS] StrategyManager loads and falls back.');
  } catch (err) {
    console.error('   💥 [FAIL] StrategyManager:', err.message);
    failed = true;
  }

  // ==========================================
  // SERVICE TESTS (MOCKING MODEL)
  // ==========================================
  
  console.log('\n🧪 Testing Service Layer...');

  // Mocking orderModel functions
  const originalCreateOrder = orderModel.createOrder;
  const originalGetOrderById = orderModel.getOrderById;
  const originalGetActiveOrder = orderModel.getActiveOrder;
  const originalCompleteExpiredOrders = orderModel.completeExpiredOrders;
  const originalLogOrderEvent = orderModel.logOrderEvent;

  let orderEventsLogged = [];

  // Mock implementation for service tests
  orderModel.logOrderEvent = async (orderId, eventType, details) => {
    orderEventsLogged.push({ orderId, eventType, details });
  };

  // Test 5: Service - Create Order
  try {
    orderModel.createOrder = async (data) => {
      return {
        order: { id: 99, status: ORDER_STATUS.PENDING },
        estimatedReadyTime: new Date(Date.now() + 100 * 1000),
        estimatedPrepSeconds: 100,
        algorithm: 'fifo'
      };
    };

    const res = await orderService.createOrder({ menuId: 1, user_id: 1, items: [], address: 'test' });
    assert(res.order.id === 99, 'Expected order ID 99');
    assert(res.remainingSeconds > 0, 'Expected positive remaining seconds');
    assert(res.order.status === ORDER_STATUS.PENDING, 'Expected pending status');
    console.log('   🛸 [PASS] Service createOrder maps structures and remaining time.');
  } catch (err) {
    console.error('   💥 [FAIL] Service createOrder:', err.message);
    failed = true;
  }

  // Test 6: Service - Fetch Order Status (Unexpired)
  try {
    orderModel.getOrderById = async (id) => {
      return {
        id,
        status: ORDER_STATUS.PENDING,
        ordpreptime: new Date(Date.now() + 200 * 1000),
        estimated_prep_seconds: 200,
        algorithm: 'weighted_category'
      };
    };

    const res = await orderService.getOrderStatus(99);
    assert(res.order.id === 99, 'Expected order ID 99');
    assert(res.remainingSeconds > 0, 'Expected positive remaining seconds');
    console.log('   🛸 [PASS] Service getOrderStatus retrieves live countdown time.');
  } catch (err) {
    console.error('   💥 [FAIL] Service getOrderStatus (Unexpired):', err.message);
    failed = true;
  }

  // Test 7: Service - Fetch Order Status (Already Completed)
  try {
    orderModel.getOrderById = async (id) => {
      return {
        id,
        status: ORDER_STATUS.COMPLETED,
        ordpreptime: new Date(Date.now() - 50 * 1000),
        estimated_prep_seconds: 200,
        algorithm: 'weighted_category'
      };
    };

    const res = await orderService.getOrderStatus(99);
    assert(res.remainingSeconds === 0, 'Expected 0 remaining seconds for completed order');
    console.log('   🛸 [PASS] Service getOrderStatus resolves immediately for completed orders.');
  } catch (err) {
    console.error('   💥 [FAIL] Service getOrderStatus (Completed):', err.message);
    failed = true;
  }

  // Test 8: Service - Completion Checker Cycle
  try {
    orderEventsLogged = [];
    orderModel.completeExpiredOrders = async () => {
      return [
        { id: 101, algorithm: 'fifo', estimated_prep_seconds: 120, time_elapsed_seconds: 125 }
      ];
    };

    const count = await orderService.runCompletionCycle();
    assert(count === 1, 'Expected 1 completed order');
    assert(orderEventsLogged.length === 1, 'Expected 1 event log entry');
    assert(orderEventsLogged[0].eventType === 'completed', 'Expected event type completed');
    assert(orderEventsLogged[0].details.status === ORDER_STATUS.COMPLETED, 'Expected details status COMPLETED');
    console.log('   🛸 [PASS] Service runCompletionCycle executes background database sweep.');
  } catch (err) {
    console.error('   💥 [FAIL] Service runCompletionCycle:', err.message);
    failed = true;
  }

  // Restore mocks
  orderModel.createOrder = originalCreateOrder;
  orderModel.getOrderById = originalGetOrderById;
  orderModel.getActiveOrder = originalGetActiveOrder;
  orderModel.completeExpiredOrders = originalCompleteExpiredOrders;
  orderModel.logOrderEvent = originalLogOrderEvent;

  console.log('\n---');
  if (failed) {
    console.error('❌ Tests completed with failures!');
    process.exit(1);
  } else {
    console.log('🎉 All Space Station Tests passed successfully!');
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('❌ Test runner error:', err);
  process.exit(1);
});
