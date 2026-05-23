const menuModel = require('../models/menuModel');

/**
 * Service to retrieve menu items with sorting and filtering applied.
 * @param {Object} queryParams - Filters and sorting options.
 * @param {string} [queryParams.sortBy] - Field to sort by ('price', 'name').
 * @param {string} [queryParams.order] - Sorting direction ('asc', 'desc').
 * @param {string} [queryParams.category] - Filter by category.
 * @param {string} [queryParams.search] - Text search for name/description.
 */
async function getMenuItems({ sortBy, order, category, search }) {
  // Pre-process search to trim extra spaces
  const cleanSearch = search ? search.trim() : null;
  const cleanCategory = category?.length ? category : null;
  
  // Format sort parameters
  const cleanSortBy = sortBy ? sortBy.trim().toLowerCase() : null;
  const cleanOrder = order ? order.trim().toUpperCase() : 'ASC';

  return await menuModel.getAll({
    sortBy: cleanSortBy,
    order: cleanOrder,
    category: cleanCategory,
    search: cleanSearch
  });
}

module.exports = {
  getMenuItems
};
