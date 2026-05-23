const { Client, Pool } = require('pg');

const dbNm = process.env.PGDATABASE || 'moonwalk_db';

const dbConfig = {
  user: process.env.PGUSER,
  host: process.env.PGHOST,
  password: process.env.PGPASSWORD,
  port: process.env.PGPORT
};

let pool;

/**
 * Ensures the target database exists in the PostgreSQL cluster,
 * then instantiates the connection pool with idle error listeners.
 */
async function initializePool() {
  const sysClient = new Client({ ...dbConfig, database: 'postgres' });
  try {
    await sysClient.connect();
    // Query pg_database safely using parameter binding
    const isDBExists = await sysClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbNm]);
    if (isDBExists.rowCount === 0) {
      // Note: Database name cannot be parameterized in CREATE DATABASE, using clean quotes is standard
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

  // Recommended by node-postgres to catch idle client connection drops
  pool.on('error', (err, client) => {
    console.error('⚠️ Unexpected database error on idle connection pool client:', err.stack);
  });
}

/**
 * Verifies database connectivity and initializes pool if not already done.
 */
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

// Export a proxy to handle the lazy/async assignment of `pool`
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