// Load environment variables first
require('dotenv').config();

// Import required packages
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
const http = require('http');
const morgan = require('morgan');
const fs = require('fs');
const multer = require('multer');

// Import BroBoard packages
const { createBroBot } = require('@broboard/brobot');
const { createChatServer } = require('@broboard/chat-system');
const { createNotificationSystem } = require('@broboard/notification-system');
const {
  OpenAIService,
  AILearningService,
  LLMAgentService,
  AIExpenseService,
  NeuralNetworkService
} = require('@broboard/ai-system');

// Import pg for PostgreSQL
const { Pool } = require('pg');

// Import routes
const authRoutes = require('./routes/auth');
const availabilityRoutes = require('./routes/availability');
const taskRoutes = require('./routes/task');
const groupRoutes = require('./routes/group');
const assignTasksRoutes = require('./routes/assignTasks');
// Import new routes for potential improvements
const notificationRoutes = require('./routes/notification');
const recurringTaskRoutes = require('./routes/recurringTasks');

// Placeholder for analytics and announcements routes if they exist
// const analyticsRoutes = require('./routes/analytics');
// const announcementRoutes = require('./routes/announcements');


// Initialize Express app
const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Initialize our systems
let broBotInstance;
let chatServer;
let notificationSystem;

// Add request ID for tracing
app.use((req, res, next) => {
  req.id = Date.now() + Math.random();
  console.log(`\x1b[36m📨 [${req.id}] ${req.method} ${req.path}\x1b[0m`);
  next();
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development, configure properly in production
  crossOriginEmbedderPolicy: false
}));

app.use(compression());

// Rate limiting and monitoring
const rateLimiter = require('./middleware/rateLimiter');
const monitoring = require('./middleware/monitoring');

app.use(monitoring.logRequest.bind(monitoring));

// Updated CORS origin to be more permissive for Replit development
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    // Allow all Replit domains and local development
    const allowedPatterns = [
      /^https?:\/\/localhost(:\d+)?$/, // Local development
      /^https:\/\/.*\.replit\.dev(:\d+)?$/, // All Replit dev domains
      /^https:\/\/.*\.repl\.co(:\d+)?$/, // All Replit production domains
      /^https:\/\/.*\.spock\.replit\.dev(:\d+)?$/, // Spock Replit domains
      /^https:\/\/.*\.pike\.replit\.dev(:\d+)?$/, // Pike Replit domains
      /^https:\/\/.*\.kirk\.replit\.dev(:\d+)?$/, // Kirk Replit domains
    ];

    // Check if origin matches any allowed pattern
    const isAllowed = allowedPatterns.some(pattern => pattern.test(origin));

    if (isAllowed) {
      callback(null, true);
    } else {
      console.log(`\x1b[31m🚫 CORS blocked request from origin: ${origin}\x1b[0m`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Request logging middleware
app.use(morgan('dev')); // Using morgan for logging

// Database performance monitoring
const dbMonitor = require('./middleware/dbMonitor');
app.use(dbMonitor);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Configure multer for handling FormData (when file uploads are needed)
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Note: Multer middleware will be added to specific routes when file upload is needed

// Debug middleware to log all API requests
app.use('/api/*', (req, res, next) => {
  console.log(`\x1b[35m📡 API Request: ${req.method} ${req.path}\x1b[0m`, req.headers.authorization ? 'with auth' : 'no auth');
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('\x1b[34m📦 Request body:\x1b[0m', req.body);
  }
  next();
});

// Test route to verify API is working
app.get('/api/test', (req, res) => {
  res.json({ message: 'API is working!', timestamp: new Date().toISOString() });
});

// 📊 API Routes (MUST be before static file serving)
// API Routes - mount all routes under /api
console.log('🔗 Mounting API routes...');
app.use('/api/auth', authRoutes);
// Apply authenticateToken middleware to routes that require authentication
app.use('/api/tasks', require('./middleware/auth'), taskRoutes);
// Duplicate expenses routes are handled in the expenses package
// app.use('/api/expenses', require('./middleware/auth'), expenseRoutes);
app.use('/api/availability', require('./middleware/auth'), availabilityRoutes);
app.use('/api/group', require('./middleware/auth'), groupRoutes);
app.use('/api/notifications', require('./middleware/auth'), notificationRoutes);
app.use('/api/announcements', require('./middleware/auth'), require('./routes/announcements')); // Assuming announcementRoutes is defined here
app.use('/api/analytics', require('./middleware/auth'), require('./routes/analytics')); // Assuming analyticsRoutes is defined here
app.use('/api/recurring-tasks', require('./middleware/auth'), recurringTaskRoutes);
app.use('/api/assign-tasks', assignTasksRoutes); // Assuming assignTasksRoutes doesn't require auth or handles it internally
const aiAnalyticsRoutes = require('./routes/aiAnalytics');
const aiAgentsRoutes = require('./routes/aiAgents');
const aiLearningRoutes = require('./routes/aiLearning');
const chatRoutes = require('./routes/chat'); // Import chat routes
app.use('/api/ai-analytics', aiAnalyticsRoutes);
app.use('/api/ai-agents', aiAgentsRoutes);
app.use('/api/ai-learning', aiLearningRoutes);
app.use('/api/chat', chatRoutes);
console.log('✅ API routes mounted successfully');


// Health check endpoint
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    // Use queryWithRetry for health check as well
    const result = await queryWithRetry('SELECT NOW()');
    dbStatus = 'connected';
  } catch (error) {
    console.log('Database health check failed:', error.message);
    dbStatus = 'error: ' + error.message;
  }

  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    database: dbStatus
  });
});


// Serve static files from frontend build
// console.log('📁 Frontend build path:', path.join(__dirname, '../frontend/build'));
// console.log('📁 Build directory exists:', fs.existsSync(path.join(__dirname, '../frontend/build')));

app.use(express.static(path.join(__dirname, '../frontend/build'), {
  setHeaders: (res, filePath) => {
    // Cache control for static assets
    if (filePath.endsWith('.js') || filePath.endsWith('.css')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
    // No cache for index.html to ensure latest version is loaded
    if (filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  }
}));

// Catch-all handler for frontend routes (SPA)
app.get('*', (req, res) => {
  // If it's an API route that doesn't exist, return 404 JSON
  if (req.path.startsWith('/api/')) {
    console.log(`\x1b[31m❌ [${req.id}] 404: API route not found\x1b[0m`);
    return res.status(404).json({
      success: false,
      error: 'API route not found'
    });
  }

  // Check if index.html exists before trying to send it
  const indexPath = path.join(__dirname, '../frontend/build/index.html');
  if (!fs.existsSync(indexPath)) {
    console.log('⚠️ Frontend build not found at:', indexPath);
    // Provide a helpful message if the build is missing
    return res.status(404).send(`
      <html>
        <head><title>BroBoard Not Found</title></head>
        <body style="font-family: Arial; text-align: center; padding: 50px; background: #1f2937; color: white;">
          <h1>🚧 Frontend Build Missing</h1>
          <p>The frontend build could not be found. Please ensure you have built the frontend.</p>
          <p style="font-size: 14px; color: #9CA3AF;">Expected build path: ${indexPath}</p>
          <p style="font-size: 14px; color: #9CA3AF;">Build directory exists: ${fs.existsSync(path.join(__dirname, '../frontend/build'))}</p>
          <button onclick="window.location.reload()" style="padding: 10px 20px; background: #059669; color: white; border: none; border-radius: 5px; cursor: pointer;">
            Retry
          </button>
        </body>
      </html>
    `);
  }

  // Otherwise serve the React app's index.html
  console.log(`\x1b[32m✅ Serving index.html for route: ${req.path}\x1b[0m`);
  res.sendFile(indexPath);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(`\x1b[31m❌ [${req.id}] Unhandled Error: ${err.stack || err.message}\x1b[0m`);

  // Database connection errors
  if (err.code === 'ECONNREFUSED' || err.message?.includes('terminating connection')) {
    return res.status(503).json({ error: 'Database connection failed or timed out' });
  }
  // Specific PostgreSQL errors
  if (err.code && err.code.startsWith('23')) { // PostgreSQL constraint violation errors (e.g., unique constraint)
    return res.status(400).json({ error: 'Database constraint violation', details: err.message });
  }
  // Handle Multer errors specifically for file uploads
  if (err instanceof multer.MulterError) {
    console.error('Multer error:', err);
    return res.status(400).json({ error: `File upload error: ${err.message}` });
  }
  // Generic server error
  res.status(500).json({ error: 'Internal Server Error' });
});


// 🗄️ Initialize Database
async function initializeDatabase() {
  console.log('🔧 Initializing database tables...');
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        group_code VARCHAR(10),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        assigned_to INTEGER REFERENCES users(id),
        created_by INTEGER REFERENCES users(id),
        priority VARCHAR(20) DEFAULT 'medium',
        status VARCHAR(20) DEFAULT 'pending',
        due_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        group_code VARCHAR(10) NOT NULL
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        description TEXT NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        category VARCHAR(100),
        paid_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
        split_with JSONB DEFAULT '[]',
        split_type VARCHAR(50) DEFAULT 'equal',
        custom_splits JSONB DEFAULT '{}',
        group_code VARCHAR(255) NOT NULL,
        notes TEXT,
        receipt_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS availability (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        day_of_week VARCHAR(20) NOT NULL,
        time_slot VARCHAR(20) NOT NULL,
        is_available BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, day_of_week, time_slot)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id SERIAL PRIMARY KEY,
        text TEXT NOT NULL,
        sender VARCHAR(255) NOT NULL,
        sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        channel VARCHAR(50) DEFAULT 'general',
        group_code VARCHAR(10) NOT NULL,
        type VARCHAR(20) DEFAULT 'text',
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('✅ Database tables initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing database tables:', error.message);
    // Depending on the severity, you might want to exit or retry
    // For now, we log and continue, assuming retry mechanisms will handle it.
  }
}

// 🚀 Start Server with Database
const startServer = async () => {
  console.log('🚀 Starting BroBoard Server...');

  // Validate JWT_SECRET
  if (!process.env.JWT_SECRET) {
    console.error('❌ JWT_SECRET environment variable is not set!');
    // Consider exiting if JWT_SECRET is critical for startup
    // process.exit(1);
  } else {
    console.log('✅ JWT_SECRET is configured');
  }

  // Test database connection
  const dbConnectionSuccessful = await testConnection();

  // Initialize Neural Network Service
  console.log('🧠 Initializing AI services...');
  try {
    // Ensure the service path is correct
    await NeuralNetworkService.initialize();
    console.log('✅ Neural Network Service initialized!');

    // Initialize other AI services
    const openAIService = new OpenAIService();
    await openAIService.initialize();
    console.log('✅ OpenAI Service initialized!');

    const aiLearningService = new AILearningService();
    await aiLearningService.initialize();
    console.log('✅ AI Learning Service initialized!');

    const llmAgentService = new LLMAgentService();
    await llmAgentService.initialize();
    console.log('✅ LLM Agent Service initialized!');

    const aiExpenseService = new AIExpenseService();
    await aiExpenseService.initialize();
    console.log('✅ AI Expense Service initialized!');

  } catch (error) {
    console.error('⚠️ AI services initialization failed:', error.message);
    console.log('📝 AI will fall back to rule-based systems');
  }

  if (!dbConnectionSuccessful) {
    console.log('⚠️ Starting server without confirmed database connection...');
    console.log('🔄 Database operations will attempt to reconnect and retry');
  } else {
    // Initialize database tables only if connection is successful
    console.log('🔧 Initializing database tables...');
    await initializeDatabase();
  }

  // Initialize BroBot, Chat Server, and Notification System
  try {
    console.log('🤖 Initializing BroBot...');
    broBotInstance = createBroBot({ logger: console }); // Pass logger for better debugging
    console.log('✅ BroBot initialized!');

    console.log('💬 Initializing Chat Server...');
    chatServer = createChatServer({
      server: httpServer, // Pass the HTTP server instance
      path: '/ws', // WebSocket endpoint
      logger: console
    });
    console.log('✅ Chat Server initialized!');

    console.log('🔔 Initializing Notification System...');
    notificationSystem = createNotificationSystem({ logger: console });
    console.log('✅ Notification System initialized!');
  } catch (error) {
    console.error('⚠️ Failed to initialize core systems:', error.message);
    // Decide how to handle critical initialization failures
  }


  // Listen on 0.0.0.0 to be accessible on Replit
  // const PORT = process.env.PORT || 5000; // Defined above
  const server = httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 BroBoard Server running on port ${PORT}`);
    console.log(`🌐 Server accessible at http://0.0.0.0:${PORT}`);
    // Construct the Replit URL dynamically
    const replUrl = `https://${process.env.REPL_SLUG ? `${process.env.REPL_SLUG}-web.${process.env.REPL_OWNER ? process.env.REPL_OWNER : 'user'}.repl.co` : 'your-replit-domain.com'}`;
    console.log(`🔗 Access your app at: ${replUrl}`);

    if (!dbConnectionSuccessful) {
      console.log('⚠️ Note: Some features may not work until database connection is fully established');
    }
  });

  // Initialize WebSocket service (if still needed separately, otherwise integrate with chatServer)
  // console.log('🔌 Initializing WebSocket service...');
  // try {
  //   const WebSocketService = require('./services/websocketService');
  //   WebSocketService.initialize(server);
  //   global.wsService = WebSocketService;
  //   console.log('✅ WebSocket service initialized!');
  // } catch (error) {
  //   console.error('⚠️ WebSocket service initialization failed:', error.message);
  // }
};

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n🛑 Received ${signal}, shutting down gracefully...`);
  try {
    console.log('🔌 Closing WebSocket connections...');
    // Assuming chatServer handles WebSocket connections
    if (chatServer) {
      await chatServer.close(); // Assuming a close method exists for the chat server
      console.log('✅ WebSocket connections closed.');
    }
    // If global.wsService is still used:
    // if (global.wsService) {
    //   await global.wsService.closeAllConnections();
    // }
  } catch (error) {
    console.error('Error closing WebSocket connections:', error);
  }
  try {
    console.log('🗄️ Closing database connections...');
    await pool.end();
    console.log('✅ Database connections closed.');
  } catch (error) {
    console.error('Error closing database connections:', error);
  }
  console.log('👋 Server shut down complete.');
  process.exit(0);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handle uncaught exceptions gracefully
process.on('uncaughtException', (err) => {
  console.error('🚨 Uncaught Exception:', err.message, err.stack);

  // Specific handling for database connection issues that might not be caught by pool
  if (err.code === '57P01' || err.message?.includes('terminating connection') || err.code === 'ECONNRESET' || err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
    console.log('🔄 Database connection error. The pool should attempt to reconnect automatically.');
    // Do not exit the process for expected database connection interruptions.
    return;
  }

  // For other critical errors, it might be safer to exit to prevent further issues
  // console.error('Exiting due to uncaught exception.');
  // process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('🚫 Unhandled Rejection at:', promise, 'reason:', reason?.message || reason);

  // Specific handling for database connection issues in promises
  if (reason && (reason.code === '57P01' || reason.message?.includes('terminating connection') || reason.code === 'ECONNRESET' || reason.code === 'ENOTFOUND' || reason.code === 'ECONNREFUSED')) {
    console.log('🔄 Database connection promise rejected. The pool should attempt to reconnect automatically.');
    // Do not exit the process.
    return;
  }

  // For other unhandled rejections, consider exiting if they are critical
  // console.error('Exiting due to unhandled promise rejection.');
  // process.exit(1);
});

console.log('Initializing BroBoard Server...');

// --- Database Connection and Initialization ---
// Initialize PostgreSQL Pool with optimization
const pool = new Pool({
  ...(process.env.DATABASE_URL ? {
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    }
  } : {
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    ssl: {
      rejectUnauthorized: false,
      sslmode: 'require'
    }
  }), // Support both DATABASE_URL and individual config
  // Connection pool optimization
  max: 20,
  min: 2,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  acquireTimeoutMillis: 60000,
  createTimeoutMillis: 8000,
  destroyTimeoutMillis: 5000,
  reapIntervalMillis: 1000,
  createRetryIntervalMillis: 200,
});

// Database query wrapper with automatic reconnection and retry logic
const queryWithRetry = async (text, params, retries = 3, delay = 2000) => {
  for (let i = 0; i < retries; i++) {
    try {
      const result = await pool.query(text, params);
      return result;
    } catch (error) {
      console.log(`Database query attempt ${i + 1} failed:`, error.message);
      // Check for common connection-related errors or specific pool errors
      if (i < retries - 1 && (error.code === '57P01' || error.message?.includes('terminating connection') || error.code === 'ECONNRESET' || error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED')) {
        console.log(`🔄 Retrying query in ${delay / 1000} seconds... (${i + 1}/${retries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        // Optionally increase delay for subsequent retries: delay *= 2;
      } else {
        throw error; // Re-throw if it's not a retryable error or retries are exhausted
      }
    }
  }
  throw new Error(`Query failed after ${retries} retries.`);
};

// Make pool and query wrapper available globally (use with caution)
global.pool = pool;
global.queryWithRetry = queryWithRetry;

// Test database connection with better error handling
const testConnection = async (maxRetries = 3, initialDelay = 3000) => {
  console.log('🔍 Testing PostgreSQL database connection...');

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const client = await pool.connect();
      const result = await client.query('SELECT NOW()');
      console.log('✅ PostgreSQL database connection successful!');
      console.log('📅 Database time:', result.rows[0].now);
      client.release();
      return true;
    } catch (error) {
      console.error(`❌ Database connection attempt ${attempt} failed:`, error.message);

      if (attempt === maxRetries) {
        console.error('❌ All database connection attempts failed');
        return false;
      }

      const delay = initialDelay * Math.pow(2, attempt - 1); // Exponential backoff
      console.log(`⏳ Retrying in ${delay / 1000} seconds... (${attempt}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  return false; // Should not reach here if maxRetries is > 0, but good for safety
};


// Start the server
startServer();
