require('dotenv').config();
const path = require('path');
const menuModel = require('../models/menuModel');
const pool = require('../config/db');

// Read the menu items JSON
const menuItemsPath = path.join(__dirname, '../data/menuItems.json');
const menuItems = require(menuItemsPath);

async function runSeed() {
  console.log('🚀 Starting menu seeder...');
  
  // We need to wait a brief moment to make sure the database pool is established
  // because db.js initializes asynchronously. Let's wait for pool initialization.
  let checks = 0;
  while (!pool.query && checks < 30) {
    await new Promise(resolve => setTimeout(resolve, 200));
    checks++;
  }

  try {
    // 1. Initialize table if it doesn't exist
    await menuModel.initializeTable();

    // 2. Clear existing menu items to avoid duplicates
    await menuModel.clearTable();

    console.log(`📥 Seeding ${menuItems.length} menu items...`);

    // 3. Insert items
    for (const item of menuItems) {
      const createdItem = await menuModel.create(item);
      console.log(`✨ Seeded: ${createdItem.name} ($${createdItem.price})`);
    }

    console.log('✅ Seeding completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

runSeed();
