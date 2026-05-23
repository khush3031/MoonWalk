const { Client, Pool } = require('pg');

const dbNm = process.env.PGDATABASE || 'moonwalk_db';

const dbConfig = {
  user: process.env.PGUSER,
  host: process.env.PGHOST,
  password: process.env.PGPASSWORD,
  port: process.env.PGPORT
};

let pool;

// Auto-bootstrapper: connects to postgres default db first, checks if target db exists,
// creates it if missing, then initializes the primary connection pool.
async function initializePool() {
  const sysClient = new Client({ ...dbConfig, database: 'postgres' });
  try {
    await sysClient.connect();
    const isDBExists = await sysClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbNm]);
    
    if (isDBExists.rowCount === 0) {
      await sysClient.query(`CREATE DATABASE "${dbNm}"`);
      console.log(`🌌 Space Command: Database "${dbNm}" successfully brought into orbit.`);
    } else {
      console.log(`🛰️ Space Command: Database "${dbNm}" is already in orbit.`);
    }
  } catch (err) {
    console.error('❌ Database Setup Error: Failed to check/create database', err.stack);
    throw err;
  } finally {
    try {
      await sysClient.end();
    } catch (endErr) {
      // Suppress minor socket end errors
    }
  }

  pool = new Pool({ ...dbConfig, database: dbNm });

  // Handle unexpected idle connection errors (highly recommended to prevent app crashes)
  pool.on('error', (err, client) => {
    console.error('⚠️ Unexpected database error on idle connection pool client:', err.stack);
  });
}

// Verifies connection is healthy on startup
async function verifyConnection() {
  if (!pool) {
    await initializePool();
  }
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
  } finally {
    client.release();
  }
}

// ES6 Proxy handles circular dependency issues (models -> pool -> db loader -> models)
// by lazy-loading the pool instance once initialized.
const poolProxy = new Proxy({}, {
  get: (target, prop) => {
    if (prop === 'verifyConnection') {
      return verifyConnection;
    }
    if (!pool) {
      return undefined;
    }
    const val = pool[prop];
    if (typeof val === 'function') {
      return val.bind(pool);
    }
    return val;
  }
});

module.exports = poolProxy;