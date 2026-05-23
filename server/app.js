require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./config/db');
const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');
const { runCompletionCycle } = require('./services/orderService');
const cron = require('node-cron');

const app = express();
const PORT = process.env.PORT || 5000;

const COMPLETION_CHECK_INTERVAL = parseInt(process.env.COMPLETION_CHECK_INTERVAL) || 30000;

// Basic headers protection (anti-clickjacking/sniffing)
app.use(helmet());

// Restrict CORS origins. Fall back to standard localhost setups.
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()) 
  : ['http://localhost:5173', 'http://localhost:3000'];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow server-to-server or locally initiated requests with no origin
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      callback(null, true);
    } else {
      callback(new Error('Blocked by secure CORS check.'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());

app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);

// Simple healthcheck query
app.get('/api/planets', async (req, res, next) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({
            status: 'success',
            message: "Moonwalk Base operational and ready for interstellar travel",
            serverTime: result.rows[0].now
        });
    } catch (err) {
        next(err);
    }
});

// Centralized error handler to prevent process crashes on unhandled controller exceptions
app.use((err, req, res, next) => {
    console.error('💥 Unhandled Server Exception:', err.stack);
    res.status(err.status || 500).json({
        status: 'error',
        message: err.message || 'An unexpected galaxy crash occurred.'
    });
});

let completionJob = null;

// Cron runs completion cycle every 30s to finalize ready/expired orders in DB
function startCompletionChecker() {
    console.log(`⏱️  Order completion checker started via Cron Job (every 30s)`);
    completionJob = cron.schedule('*/30 * * * * *', async () => {
        try {
            await runCompletionCycle();
        } catch (error) {
            console.error('❌ Completion checker error:', error.stack);
        }
    });
}

let server;

async function startServer() {
    console.log('🌌 Moonwalk Space Station: Initiating launch sequence...');
    try {
        // 1. Verify DB is reachable
        await pool.verifyConnection();
        console.log('✅ Connection verification: Operational.');

        // 2. Initialize schemas
        const menuModel = require('./models/menuModel');
        const orderModel = require('./models/orderModel');
        await menuModel.initializeTable();
        await orderModel.initializeOrder();

        // 3. Auto-seed menu table on startup if empty (saves running seed script manually)
        const menuCount = await menuModel.countItems();
        if (menuCount === 0) {
            console.log('📥 Space Command: Menu table is empty. Starting auto-seed...');
            const path = require('path');
            const menuItems = require(path.join(__dirname, 'data/menuItems.json'));
            for (const item of menuItems) {
                await menuModel.create(item);
            }
            console.log(`✨ Space Command: Successfully auto-seeded ${menuItems.length} stellar items.`);
        } else {
            console.log(`🛰️ Space Command: Menu table online with ${menuCount} dishes. Skipping seed.`);
        }

        server = app.listen(PORT, () => {
            console.log(`🚀 Moonwalk Space Server is orbiting at port ${PORT}`);
            startCompletionChecker();
        });

    } catch (startupErr) {
        console.error('💥 Launch Aborted: Failed to boot Moonwalk Station safely', startupErr.stack);
        process.exit(1);
    }
}

startServer();

// Gracefully shutdown the connection pool, stop timers, and finish ongoing sweeps
function gracefulShutdown(signal) {
    console.log(`\n🛑 ${signal} received. Starting graceful shutdown...`);

    if (completionJob) {
        completionJob.stop();
        completionJob = null;
        console.log('   ⏱️  Completion checker Cron Job stopped');
    }
    
    if (server) {
        server.close(async () => {
            console.log('   🔌 HTTP server closed');
            try {
                await runCompletionCycle();
                console.log('   ✅ Final completion cycle done');
            } catch (err) {
                console.error('   ⚠️  Final completion cycle failed:', err.message);
            }
            console.log('👋 Shutdown complete. Goodbye!');
            process.exit(0);
        });
    } else {
        process.exit(0);
    }

    setTimeout(() => {
        console.error('⚠️  Forced exit after timeout');
        process.exit(1);
    }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));