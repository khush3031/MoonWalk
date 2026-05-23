const menuService = require('../services/menuService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Controller handler for fetching all menu items.
 * Handles parsing query parameters and executing response states.
 */
async function getMenuItems(req, res) {
  try {
    const { sortBy, order, category, search } = req.query;
    
    const items = await menuService.getMenuItems({ sortBy, order, category, search });
    
    return sendSuccess(res, 'Menu items retrieved successfully', items);
  } catch (err) {
    console.error('❌ Controller Error in getMenuItems:', err);
    return sendError(res, 'Failed to retrieve menu items', 500, err);
  }
}

module.exports = {
  getMenuItems
};
