const pool = require('../config/db');
const { 
  TOTAL_CHEFS, 
  MAX_PENDING_ORDERS_PER_CHEF, 
  DEFAULT_PREP_TIME_SECONDS, 
  PREP_STRATEGY, 
  ORDER_STATUS 
} = require('../config/constant');
const strategyManager = require('../strategies/StrategyManager');

/**
 * Initialize the orders table, the order_events audit log table, and performance indexes.
 * Called once on server startup.
 */
async function initializeOrder() {
    const createOrderTableQuery = `
    CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        items JSONB NOT NULL,
        address TEXT NOT NULL,
        ordPrepTime TIMESTAMP,
        menuId INTEGER,
        total_price DECIMAL(10, 2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        algorithm VARCHAR(50) NOT NULL DEFAULT 'batch_average',
        estimated_prep_seconds INTEGER,
        completed_at TIMESTAMP,
        time_elapsed_seconds INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    `;

    const createOrderEventsTableQuery = `
    CREATE TABLE IF NOT EXISTS order_events (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL,
        event_type VARCHAR(50) NOT NULL,
        algorithm VARCHAR(50),
        estimated_seconds INTEGER,
        elapsed_seconds INTEGER,
        status VARCHAR(50),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    `;

    const createIndexesQuery = `
    CREATE INDEX IF NOT EXISTS idx_orders_status_prep ON orders(status, ordPrepTime);
    CREATE INDEX IF NOT EXISTS idx_orders_menu_id ON orders(menuId);
    CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events(order_id);
    `;

    try {
        await pool.query(createOrderTableQuery);
        await pool.query(createOrderEventsTableQuery);
        await pool.query(createIndexesQuery);

        // Run migrations to guarantee newer columns exist if the table was created earlier without them
        await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS algorithm VARCHAR(50) NOT NULL DEFAULT 'batch_average'");
        await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS estimated_prep_seconds INTEGER");
        await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP");
        await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS time_elapsed_seconds INTEGER");
        
        console.log('🌌 Schema: "orders" and "order_events" tables + indexes verified/created successfully.');
    } catch (error) {
        console.error('❌ Schema Error: Failed to initialize order tables', error.stack);
        throw error;
    }
}

/**
 * Create a new order using the selected preparation time strategy.
 *
 * Supported Strategies:
 *   1. batch_average: Calculates based on historical average and chef capacity batching.
 *   2. fifo: Calculates based on baseline time plus backlog queue delay.
 *   3. weighted_category: Applies a category weight multiplier scaled with kitchen capacity.
 *
 * @param {Object} orderData - { user_id, items, address, total_price, menuId }
 * @returns {Object} - { order, pendingOrderCount, estimatedReadyTime, estimatedPrepSeconds, algorithm }
 */
async function createOrder(orderData) {
    try {
        const activeStrategy = strategyManager.getStrategy(PREP_STRATEGY);

        // Step 1: Count pending orders across the entire kitchen
        const pendingQuery = `
            SELECT COUNT(*) AS pending_order_count
            FROM orders
            WHERE status = $1
        `;
        const pendingResult = await pool.query(pendingQuery, [ORDER_STATUS.PENDING]);
        const pendingOrderCount = Number(pendingResult.rows[0].pending_order_count);

        // Step 2: Assemble kitchen config dynamically from env variables
        const kitchenConfig = {
            totalChefs: TOTAL_CHEFS,
            maxOrdersPerChef: MAX_PENDING_ORDERS_PER_CHEF,
            defaultPrepSeconds: DEFAULT_PREP_TIME_SECONDS
        };

        // Step 3: Run the calculation using the active strategy
        const { estimatedPrepSeconds, metadata } = await activeStrategy.calculatePrepTime({
            orderData,
            pendingOrderCount,
            pool,
            kitchenConfig
        });

        // Step 4: Compute absolute ready timestamp
        console.log(`⏱️  Strategy "${activeStrategy.name}" estimated prep time: ${estimatedPrepSeconds} seconds (Pending Orders: ${pendingOrderCount})`);
        const estimatedReadyTime = new Date(Date.now() + estimatedPrepSeconds * 1000);
        console.log(`📅 Estimated ready time: ${estimatedReadyTime.toISOString()}`);
        const algorithm = activeStrategy.name;

        // Step 5: Insert order with algorithm tracking fields
        const insertQuery = `
            INSERT INTO orders (
                user_id,
                items,
                address,
                total_price,
                menuId,
                ordPrepTime,
                algorithm,
                estimated_prep_seconds,
                status
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `;
        const values = [
            orderData.user_id,
            JSON.stringify(orderData.items),
            orderData.address,
            orderData.total_price,
            orderData.menuId,
            estimatedReadyTime,
            algorithm,
            estimatedPrepSeconds,
            ORDER_STATUS.PENDING
        ];
        const result = await pool.query(insertQuery, values);
        const order = result.rows[0];

        // Step 6: Log the 'created' event in order_events for audit log
        await logOrderEvent(order.id, 'created', {
            algorithm,
            estimatedSeconds: estimatedPrepSeconds,
            status: ORDER_STATUS.PENDING,
            metadata
        });

        return {
            order,
            pendingOrderCount,
            estimatedReadyTime,
            estimatedPrepSeconds,
            algorithm
        };
    } catch (error) {
        console.error('❌ Error: Failed to create order', error.stack);
        throw error;
    }
}

/**
 * Fetch a single order by its ID.
 * @param {number} orderId
 * @returns {Object|null}
 */
async function getOrderById(orderId) {
    try {
        const query = `SELECT * FROM orders WHERE id = $1`;
        const result = await pool.query(query, [orderId]);
        return result.rows[0] || null;
    } catch (error) {
        console.error('❌ Error: Failed to fetch order', error.stack);
        throw error;
    }
}

/**
 * Fetch all active (pending & not yet ready) orders for a user.
 * @param {number} userId
 * @returns {Array}
 */
async function getActiveOrder(userId) {
    try {
        const query = `
            SELECT * FROM orders
            WHERE user_id = $1
            AND status = $2
            AND ordPrepTime > NOW()
            ORDER BY created_at DESC
        `;
        const result = await pool.query(query, [userId, ORDER_STATUS.PENDING]);
        return result.rows;
    } catch (error) {
        console.error('❌ Error: Failed to fetch active order', error.stack);
        throw error;
    }
}

/**
 * Mark all expired pending orders as 'completed'.
 * An order is expired when its ordPrepTime <= NOW() and status is still 'pending'.
 *
 * For each completed order, this records:
 *   - completed_at: the current timestamp
 *   - time_elapsed_seconds: actual seconds from created_at to now
 *   - updated_at: current timestamp
 *   - status: 'completed'
 *
 * @returns {Array} - List of order IDs that were just completed.
 */
async function completeExpiredOrders() {
    try {
        const query = `
            UPDATE orders
            SET
                status = $1,
                completed_at = NOW(),
                time_elapsed_seconds = EXTRACT(EPOCH FROM (NOW() - created_at))::INTEGER,
                updated_at = NOW()
            WHERE status = $2
            AND ordPrepTime <= NOW()
            RETURNING id, time_elapsed_seconds, estimated_prep_seconds, algorithm
        `;
        const result = await pool.query(query, [ORDER_STATUS.COMPLETED, ORDER_STATUS.PENDING]);
        return result.rows;
    } catch (error) {
        console.error('❌ Error: Failed to complete expired orders', error.stack);
        throw error;
    }
}

/**
 * Log a significant event in the order_events audit table.
 *
 * @param {number} orderId - The order ID.
 * @param {string} eventType - Event type: 'created', 'completed', 'status_changed'.
 * @param {Object} details - { algorithm, estimatedSeconds, elapsedSeconds, status, metadata }
 */
async function logOrderEvent(orderId, eventType, details = {}) {
    try {
        const query = `
            INSERT INTO order_events (
                order_id,
                event_type,
                algorithm,
                estimated_seconds,
                elapsed_seconds,
                status,
                metadata
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        const values = [
            orderId,
            eventType,
            details.algorithm || null,
            details.estimatedSeconds || null,
            details.elapsedSeconds || null,
            details.status || null,
            details.metadata ? JSON.stringify(details.metadata) : null
        ];
        await pool.query(query, values);
    } catch (error) {
        // Non-critical — log but don't throw to avoid breaking the main flow
        console.error('⚠️ Warning: Failed to log order event', error.stack);
    }
}

/**
 * Force-complete a specific order if it has expired but is still pending.
 * @param {number} orderId
 * @returns {Object|null} The updated order if it was completed, or null.
 */
async function completeOrderById(orderId) {
    try {
        const query = `
            UPDATE orders
            SET
                status = $1,
                completed_at = NOW(),
                time_elapsed_seconds = EXTRACT(EPOCH FROM (NOW() - created_at))::INTEGER,
                updated_at = NOW()
            WHERE id = $2
            AND status = $3
            AND ordPrepTime <= NOW()
            RETURNING *
        `;
        const result = await pool.query(query, [ORDER_STATUS.COMPLETED, orderId, ORDER_STATUS.PENDING]);
        return result.rows[0] || null;
    } catch (error) {
        console.error(`❌ Error: Failed to complete order ${orderId}`, error.stack);
        throw error;
    }
}

module.exports = {
    initializeOrder,
    createOrder,
    getOrderById,
    getActiveOrder,
    completeExpiredOrders,
    completeOrderById,
    logOrderEvent
};