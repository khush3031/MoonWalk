const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menuController');

/**
 * Route mapping for Menu Items
 * GET /api/menu - Retrieve, search, filter, and sort menu items
 */
router.get('/', menuController.getMenuItems);

module.exports = router;
