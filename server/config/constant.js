const TOTAL_CHEFS = parseInt(process.env.TOTAL_CHEFS) || 18;
const MAX_PENDING_ORDERS_PER_CHEF = parseInt(process.env.MAX_PENDING_ORDERS_PER_CHEF) || 6;
const DEFAULT_PREP_TIME_SECONDS = parseInt(process.env.DEFAULT_PREP_SECONDS) || 600;
const PREP_STRATEGY = process.env.PREP_STRATEGY || 'batch_average';

const ORDER_STATUS = {
    PENDING: 'pending',
    COMPLETED: 'completed'
};

module.exports = {
    TOTAL_CHEFS,
    MAX_PENDING_ORDERS_PER_CHEF,
    DEFAULT_PREP_TIME_SECONDS,
    PREP_STRATEGY,
    ORDER_STATUS
};