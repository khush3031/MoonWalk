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

// Interval in ms for the order completion checker (default: 30 seconds)
const COMPLETION_CHECK_INTERVAL = parseInt(process.env.COMPLETION_CHECK_INTERVAL) || 30000;

// Security Hardening: Helmet protects secure HTTP headers
app.use(helmet());

// Security Hardening: Configured CORS restrictions
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()) 
  : ['http://localhost:5173', 'http://localhost:3000'];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, or postman) or if it's in the list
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

// Routes
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);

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

// Global Centralized Error Handling Middleware
app.use((err, req, res, next) => {
    console.error('💥 Unhandled Server Exception:', err.stack);
    res.status(err.status || 500).json({
        status: 'error',
        message: err.message || 'An unexpected galaxy crash occurred.'
    });
});

let completionJob = null;

function startCompletionChecker() {
    console.log(`⏱️  Order completion checker started via Cron Job (every 30s)`);
    completionJob = cron.schedule('*/30 * * * * *', async () => {
        try {
            console.log('🔍 Running scheduled order completion cycle...');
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
        // 1. Verify database connection
        await pool.verifyConnection();
        console.log('✅ Connection verification: Operational.');

        // 2. Initialize schemas & tables
        const menuModel = require('./models/menuModel');
        const orderModel = require('./models/orderModel');
        await menuModel.initializeTable();
        await orderModel.initializeOrder();

        // 3. Auto-seed menu table if empty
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

        // 4. Bind server to port
        server = app.listen(PORT, () => {
            console.log(`🚀 Moonwalk Space Server is orbiting at port ${PORT}`);
            // Start the periodic order completion checker after server is up
            startCompletionChecker();
        });

    } catch (startupErr) {
        console.error('💥 Launch Aborted: Failed to boot Moonwalk Station safely', startupErr.stack);
        process.exit(1);
    }
}

startServer();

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