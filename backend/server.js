const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const morgan = require('morgan'); // Imported morgan for logging
const helmet = require('helmet');
const compression = require('compression');
// const Database = require('@replit/database'); // Imported Database - Replaced with pg
const multer = require('multer'); // Added multer

// Import pg for PostgreSQL
const { Pool } = require('pg');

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

// Make pool available globally for models
global.pool = pool;

// Test database connection
pool.query('SELECT NOW()', (err, result) => {
  if (err) {
    console.error('❌ Database connection test failed:', err);
  } else {
    console.log('✅ Database connected successfully at:', result.rows[0].now);
  }
});

if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET environment variable is required');
  console.log('Please add a JWT_SECRET to the Secrets tool in Replit');
  console.log('⚠️  Server will continue with a temporary secret for development');
  process.env.JWT_SECRET = 'temporary-dev-secret-please-add-real-secret';
}


// 🔧 Middleware

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false // Required for Replit
}));

// Compression middleware
app.use(compression());

// Initialize app without rate limiting

app.use(cors({
  origin: [
    'https://ee7e8a19-d704-4e02-a7d4-cba8cc7dc71d-00-1v7jq868lyuul.spock.replit.dev',
    'https://ee7e8a19-d704-4e02-a7d4-cba8cc7dc71d-00-1v7jq868lyuul.spock.replit.dev:3001',
    'http://localhost:3001',
    'http://localhost:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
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

// Note: Multer middleware will be added to specific routes when file upload is implemented

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'BroBoard Backend is running! 🚀' });
});

// Debug middleware to log all API requests
app.use('/api/*', (req, res, next) => {
  console.log(`📡 API Request: ${req.method} ${req.path}`);
  next();
});

// Test route to verify API is working
app.get('/api/test', (req, res) => {
  res.json({ message: 'API is working!', timestamp: new Date().toISOString() });
});

// 📊 API Routes (MUST be before static file serving)
console.log('🔗 Registering API routes...');
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/assign-tasks', assignTasksRoutes);
app.use('/api/group', groupRoutes);
app.use('/api/expenses', expenseRoutes);
// Register new API routes for potential improvements
app.use('/api/notification', notificationRoutes);
app.use('/api/recurring-tasks', recurringTaskRoutes);
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/announcements', require('./routes/announcements'));
console.log('✅ API routes registered successfully');

// Serve static files from frontend build
const frontendBuildPath = path.join(__dirname, '../frontend/build');
app.use(express.static(frontendBuildPath));

// Catch all handler: send back React's index.html file for any non-API routes
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, '../frontend/build/index.html');

  // Check if index.html exists
  if (!fs.existsSync(indexPath)) {
    console.log('⚠️ Frontend build not found, serving fallback');
    console.log('📁 Looking for build at:', indexPath);
    console.log('📁 Build directory exists:', fs.existsSync(frontendBuildPath));
    return res.status(503).json({
      error: 'Frontend build not available',
      message: 'Please wait for the frontend to build or run: cd frontend && npm run build'
    });
  }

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

// Database initialization will be imported dynamically

// Import cache service
// const cacheService = require('./services/cacheService');

// 🗄️ Initialize Database
async function testConnection() {
  try {
    console.log('🔍 Testing PostgreSQL database connection...');

    const client = await pool.connect();
    try {
      const result = await client.query('SELECT NOW()');
      console.log('✅ PostgreSQL database connection successful!');
      console.log('📅 Database time:', result.rows[0].now);
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('❌ PostgreSQL database connection failed:', error);
  }
}

// 🚀 Start Server with Database
async function startServer() {
  try {
    await testConnection();
    
    // Import database initialization dynamically
    const { initializeDatabase } = require('./models/database');
    await initializeDatabase();

    // Add global error handler for database pool
    global.pool.on('error', (err) => {
      console.error('Database pool error:', err);
      // Don't exit process, just log the error
    });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 BroBoard Server running at http://0.0.0.0:${PORT}`);
      console.log(`📋 API endpoints available at http://0.0.0.0:${PORT}/api/`);
      console.log(`🌐 Frontend served at http://0.0.0.0:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Global error handlers to prevent crashes
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Don't exit process for database connection errors
  if (error.code !== '57P01' && !error.message.includes('terminating connection')) {
    process.exit(1);
  }
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit process for database connection errors
});

console.log('Initializing BroBoard Server...');

startServer();