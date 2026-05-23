const pool = require('../config/db');

/**
 * Initialize the menu_items table schema.
 */
async function initializeTable() {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS menu_items (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      price DECIMAL(10, 2) NOT NULL,
      category VARCHAR(100) NOT NULL,
      image_url TEXT,
      is_available BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.query(createTableQuery);
    console.log('🌌 Schema: "menu_items" table verified/created successfully.');
  } catch (err) {
    console.error('❌ Schema Error: Failed to initialize "menu_items" table', err.stack);
    throw err;
  }
}

/**
 * Fetch all menu items from database with optional filters and sorting.
 */
async function getAll({ sortBy, order, category, search }) {
  let query = 'SELECT * FROM menu_items WHERE is_available = true';
  const queryParams = [];
  let paramIndex = 1;

  if (category) {
    const categoryArray = Array.isArray(category)
      ? category
      : (typeof category === 'string' ? category.split(',').map(c => c.trim()).filter(Boolean) : [category]);

    if (categoryArray.length > 0) {
      const placeholders = categoryArray.map((_, i) => `$${paramIndex + i}`).join(', ');
      query += ` AND category IN (${placeholders})`;
      queryParams.push(...categoryArray);
      paramIndex += categoryArray.length;
    }
  }

  if (search) {
    query += ` AND (name ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
    queryParams.push(`%${search}%`);
    paramIndex++;
  }

  // Handle sorting safely
  if (sortBy) {
    const allowedSortFields = ['price', 'name'];
    const allowedOrders = ['ASC', 'DESC'];

    const sortField = allowedSortFields.includes(sortBy.toLowerCase()) 
      ? sortBy.toLowerCase() 
      : 'name';
      
    const sortOrder = allowedOrders.includes(order?.toUpperCase()) 
      ? order.toUpperCase() 
      : 'ASC';

    query += ` ORDER BY ${sortField} ${sortOrder}`;
  } else {
    query += ` ORDER BY id ASC`;
  }

  try {
    const { rows } = await pool.query(query, queryParams);
    return rows;
  } catch (err) {
    console.error('❌ Database Error: Failed to fetch menu items', err.stack);
    throw err;
  }
}

/**
 * Insert a single menu item.
 */
async function create({ name, description, price, category, image_url }) {
  const query = `
    INSERT INTO menu_items (name, description, price, category, image_url)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  const values = [name, description, price, category, image_url];
  try {
    const { rows } = await pool.query(query, values);
    return rows[0];
  } catch (err) {
    console.error('❌ Database Error: Failed to create menu item', err.stack);
    throw err;
  }
}

/**
 * Truncate the menu_items table.
 */
async function clearTable() {
  try {
    await pool.query('TRUNCATE TABLE menu_items RESTART IDENTITY CASCADE;');
    console.log('🧹 Database: "menu_items" table cleared.');
  } catch (err) {
    console.error('❌ Database Error: Failed to clear "menu_items" table', err.stack);
    throw err;
  }
}

/**
 * Fetch all distinct categories from menu items.
 */
async function getCategories() {
  const query = 'SELECT DISTINCT category FROM menu_items WHERE is_available = true ORDER BY category ASC;';
  try {
    const { rows } = await pool.query(query);
    return rows.map(row => row.category);
  } catch (err) {
    console.error('❌ Database Error: Failed to fetch categories', err.stack);
    throw err;
  }
}

/**
 * Count the number of menu items currently stored in the database.
 * Useful for checking if the seeding script needs to run.
 * @returns {Promise<number>}
 */
async function countItems() {
  const query = 'SELECT COUNT(*)::INTEGER AS count FROM menu_items;';
  try {
    const { rows } = await pool.query(query);
    return rows[0].count || 0;
  } catch (err) {
    console.error('❌ Database Error: Failed to count menu items', err.stack);
    throw err;
  }
}

module.exports = {
  initializeTable,
  getAll,
  create,
  clearTable,
  getCategories,
  countItems
};

