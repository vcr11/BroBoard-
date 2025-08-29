const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const morgan = require('morgan'); // Imported morgan for logging
const multer = require('multer'); // Added multer
const compression = require('compression');
const helmet = require('helmet');

// Import pg for PostgreSQL
const { Pool } = require('pg');

// Import authentication middleware
const authenticateToken = require('./middleware/auth');

dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const availabilityRoutes = require('./routes/availability');
const taskRoutes = require('./routes/task');
const groupRoutes = require('./routes/group');
const assignTasksRoutes = require('./routes/assignTasks');
const expenseRoutes = require('./routes/expense');
// Import new routes for potential improvements
const notificationRoutes = require('./routes/notification');
const recurringTaskRoutes = require('./routes/recurringTasks');

// Placeholder for analytics and announcements routes if they exist
// const analyticsRoutes = require('./routes/analytics');
// const announcementRoutes = require('./routes/announcements');


const app = express();
const PORT = process.env.PORT || 3000;

// Get __dirname equivalent in ES modules
// In CommonJS, __dirname is already available.
// If this code were to be run in an ES module context, the following would be needed:
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// However, since we are converting to CommonJS, we will use the existing __dirname.

// Initialize PostgreSQL Pool with optimization
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: {
    rejectUnauthorized: false // Required for some cloud PostgreSQL instances like Render
  },
  // Connection pool optimization
  max: 20, // Maximum number of connections
  min: 2, // Minimum number of connections
  idleTimeoutMillis: 30000, // Close idle connections after 30 seconds
  connectionTimeoutMillis: 10000, // Wait 10 seconds for connection
  acquireTimeoutMillis: 60000, // Wait 60 seconds to acquire connection
  createTimeoutMillis: 8000, // Wait 8 seconds for new connection creation
  destroyTimeoutMillis: 5000, // Wait 5 seconds to destroy connection
  reapIntervalMillis: 1000, // Check for idle connections every second
  createRetryIntervalMillis: 200, // Retry creating connection every 200ms
});

// Database query wrapper with automatic reconnection
const queryWithRetry = async (text, params, retries = 3) => {
  for (let i = 0; i < retries; i++) {
    try {
      const result = await pool.query(text, params);
      return result;
    } catch (error) {
      console.log(`Database query attempt ${i + 1} failed:`, error.message);

      // If it's a connection error and we have retries left, wait and try again
      if ((error.code === '57P01' || error.message?.includes('terminating connection')) && i < retries - 1) {
        console.log(`🔄 Retrying query in 2 seconds... (${i + 1}/${retries})`);
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }
      throw error;
    }
  }
};

// Make pool and query wrapper available globally for models
global.pool = pool;
global.queryWithRetry = queryWithRetry;

// Test database connection with better error handling
const testConnection = async (maxRetries = 3) => {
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

      console.log(`⏳ Retrying in 3 seconds... (${attempt}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
};

if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET environment variable is required');
  console.log('Please add a JWT_SECRET to the Secrets tool in Replit');
  console.log('⚠️  Server will continue with a temporary secret for development');
  process.env.JWT_SECRET = 'temporary-dev-secret-please-add-real-secret';
}


// 🔧 Middleware

// Production security and performance middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development, configure properly in production
  crossOriginEmbedderPolicy: false
}));

app.use(compression());

// Rate limiting and monitoring
const rateLimiter = require('./middleware/rateLimiter');
const monitoring = require('./middleware/monitoring');
const { cacheMiddleware } = require('./middleware/caching');

app.use(monitoring.logRequest.bind(monitoring));

app.use(cors({
  origin: [
    'http://localhost:3000', 
    'http://localhost:3001', 
    'http://localhost:5000',
    'https://3000-workspace.vchandrashekarr.replit.dev',
    'https://3001-workspace.vchandrashekarr.replit.dev', 
    /https:\/\/.*\.replit\.dev$/
  ],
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
  console.log(`📡 API Request: ${req.method} ${req.path}`, req.headers.authorization ? 'with auth' : 'no auth');
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('📦 Request body:', req.body);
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
app.use('/api/tasks', authenticateToken, taskRoutes);
app.use('/api/expenses', authenticateToken, expenseRoutes);
app.use('/api/availability', authenticateToken, availabilityRoutes);
app.use('/api/group', authenticateToken, groupRoutes);
app.use('/api/notifications', authenticateToken, notificationRoutes);
app.use('/api/announcements', authenticateToken, require('./routes/announcements')); // Assuming announcementRoutes is defined here
app.use('/api/analytics', authenticateToken, require('./routes/analytics')); // Assuming analyticsRoutes is defined here
app.use('/api/recurring-tasks', authenticateToken, recurringTaskRoutes);
app.use('/api/assign-tasks', require('./routes/assignTasks'));
const aiAnalyticsRoutes = require('./routes/aiAnalytics');
const aiAgentsRoutes = require('./routes/aiAgents');
const assignTasksRouter = require('./routes/assignTasks');
app.use('/api/ai-analytics', authenticateToken, aiAnalyticsRoutes);
app.use('/api/assign-tasks', assignTasksRouter);
console.log('✅ API routes mounted successfully');


// Health check endpoint
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    const result = await pool.query('SELECT NOW()');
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
const frontendBuildPath = path.join(__dirname, '../frontend/build');

// Log the build path for debugging
console.log('📁 Frontend build path:', frontendBuildPath);
console.log('📁 Build directory exists:', fs.existsSync(frontendBuildPath));

// Add logging for static file serving
app.use(express.static(frontendBuildPath, {
  setHeaders: (res, path) => {
    if (path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

// Add a specific route for the root to help with debugging
app.get('/', (req, res) => {
  const indexPath = path.join(__dirname, '../frontend/build/index.html');

  console.log('🔍 Root route requested');
  console.log('📁 Looking for index.html at:', indexPath);

  if (!fs.existsSync(indexPath)) {
    console.log('⚠️ Frontend build not found at:', indexPath);
    console.log('📁 Build directory exists:', fs.existsSync(frontendBuildPath));

    // List contents of build directory if it exists
    if (fs.existsSync(frontendBuildPath)) {
      console.log('📁 Build directory contents:', fs.readdirSync(frontendBuildPath));
    }

    // Try to check if frontend directory exists
    const frontendDir = path.join(__dirname, '../frontend');
    console.log('📁 Frontend directory exists:', fs.existsSync(frontendDir));
    if (fs.existsSync(frontendDir)) {
      console.log('📁 Frontend directory contents:', fs.readdirSync(frontendDir));
    }

    return res.status(503).send(`
      <html>
        <head><title>BroBoard - Building...</title></head>
        <body style="font-family: Arial; text-align: center; padding: 50px; background: #1f2937; color: white;">
          <h1>🚧 BroBoard is Building...</h1>
          <p>The frontend is being compiled. Please wait a moment and refresh.</p>
          <p style="font-size: 14px; color: #9CA3AF;">Expected build path: ${indexPath}</p>
          <p style="font-size: 14px; color: #9CA3AF;">Build directory exists: ${fs.existsSync(frontendBuildPath)}</p>
          <button onclick="window.location.reload()" style="padding: 10px 20px; background: #059669; color: white; border: none; border-radius: 5px; cursor: pointer;">
            Refresh Page
          </button>
          <script>
            // Auto-refresh every 5 seconds if build doesn't exist
            setTimeout(() => window.location.reload(), 5000);
          </script>
        </body>
      </html>
    `);
  }

  console.log('📄 Serving index.html from:', indexPath);
  res.sendFile(indexPath, (err) => {
    if (err) {
      console.error('❌ Error serving index.html:', err);
      res.status(500).send('Error serving application');
    }
  });
});

// Catch all handler: send back React's index.html file for any non-API routes
app.get('*', (req, res) => {
  // Skip API routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }

  const indexPath = path.join(__dirname, '../frontend/build/index.html');

  // Check if index.html exists
  if (!fs.existsSync(indexPath)) {
    console.log('⚠️ Frontend build not found for route:', req.path);
    console.log('📁 Looking for build at:', indexPath);
    console.log('📁 Build directory exists:', fs.existsSync(frontendBuildPath));

    return res.status(503).send(`
      <html>
        <head><title>BroBoard - Building...</title></head>
        <body style="font-family: Arial; text-align: center; padding: 50px; background: #1f2937; color: white;">
          <h1>🚧 BroBoard is Building...</h1>
          <p>The frontend is being compiled. Please wait a moment and refresh.</p>
          <button onclick="window.location.reload()" style="padding: 10px 20px; background: #059669; color: white; border: none; border-radius: 5px; cursor: pointer;">
            Refresh Page
          </button>
        </body>
      </html>
    `);
  }

  console.log('📄 Serving index.html for route:', req.path);
  res.sendFile(indexPath);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('🚨 Unhandled Error:', err);

  // Database connection errors
  if (err.code === 'ECONNREFUSED') {
    return res.status(503).json({ error: 'Database connection failed' });
  }

  // PostgreSQL errors
  if (err.code && err.code.startsWith('23')) {
    return res.status(400).json({ error: 'Database constraint violation' });
  }

  // Handle Multer errors specifically
  if (err instanceof multer.MulterError) {
    console.error('Multer error:', err);
    return res.status(400).json({ error: `File upload error: ${err.message}` });
  }

  res.status(500).json({ error: 'Something went wrong!' });
});

// 🗄️ Initialize Database
async function initializeDatabase() {
  console.log('🔧 Initializing database tables...');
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

  console.log('✅ Database tables initialized successfully');
}

// 🚀 Start Server with Database
const startServer = async () => {
  console.log('🚀 Starting BroBoard Server...');

  // Test database connection
  console.log('🔍 Testing PostgreSQL database connection...');
  try {
    await pool.query('SELECT 1');
    console.log('✅ Database connection successful!');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.log('⚠️  Server will continue but database operations may fail');
  }

  // Initialize Neural Network Service
  console.log('🧠 Initializing AI services...');
  try {
    const NeuralNetworkService = require('./services/neuralNetworkService');
    await NeuralNetworkService.initialize();
    console.log('✅ Neural Network Service initialized!');
  } catch (error) {
    console.error('⚠️ Neural Network Service initialization failed:', error.message);
    console.log('📝 AI will fall back to rule-based systems');
  }

  // Test database connection first
  const connectionSuccessful = await testConnection();

  if (!connectionSuccessful) {
    console.log('⚠️ Starting server without database connection...');
    console.log('🔄 Database operations will be retried automatically');
  } else {
    // Initialize database tables only if connection is successful
    console.log('🔧 Initializing database tables...');
    await initializeDatabase();
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 BroBoard Server running on port ${PORT}`);
    console.log(`🌐 Server accessible at http://0.0.0.0:${PORT}`);
    console.log(`🔗 Access your app at: https://${PORT}-workspace.${process.env.REPL_OWNER || 'user'}.replit.dev`);

    if (!connectionSuccessful) {
      console.log('⚠️ Note: Some features may not work until database connection is established');
    }
  });

  // Initialize WebSocket service
  console.log('🔌 Initializing WebSocket service...');
  const WebSocketService = require('./services/websocketService');
  WebSocketService.initialize(server);
  global.wsService = WebSocketService;
  console.log('✅ WebSocket service initialized!');
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Received SIGINT, closing database connections...');
  await pool.end();
  console.log('✅ Database connections closed');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🛑 Received SIGTERM, closing database connections...');
  await pool.end();
  console.log('✅ Database connections closed');
  process.exit(0);
});

// Handle uncaught exceptions gracefully
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err.message);

  // If it's a database connection error, handle it gracefully
  if (err.code === '57P01' || err.message?.includes('terminating connection')) {
    console.log('🔄 Database connection interrupted (Neon compute sleep), will reconnect on next query');
    // Don't exit the process, let the pool handle reconnection
    return;
  }

  // For other database errors, also handle it gracefully
  if (err.code === 'ECONNRESET' || err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
    console.log('🔄 Database connection error, pool will handle reconnection automatically');
    return;
  }

  // Don't exit the process for database errors
  console.error('Non-database error:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection:', reason?.message || reason);

  // If it's a database connection error, log it but don't crash
  if (reason && (reason.code === '57P01' || reason.message?.includes('terminating connection'))) {
    console.log('🔄 Database connection promise rejected (Neon compute sleep), pool will reconnect automatically');
    return;
  }

  // Handle other database connection errors
  if (reason && (reason.code === 'ECONNRESET' || reason.code === 'ENOTFOUND' || reason.code === 'ECONNREFUSED')) {
    console.log('🔄 Database connection promise rejected, pool will handle reconnection');
    return;
  }

  // Don't crash the process for database connection issues't exit the process, just log the error
});

console.log('Initializing BroBoard Server...');

startServer();