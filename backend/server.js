const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const morgan = require('morgan'); // Imported morgan for logging
// const Database = require('@replit/database'); // Imported Database - Replaced with pg

// Import pg for PostgreSQL
const { Pool } = require('pg');

dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const availabilityRoutes = require('./routes/availability');
const taskRoutes = require('./routes/task');
const groupRoutes = require('./routes/group');
const assignTasksRoutes = require('./routes/assignTasks');

const app = express();
const PORT = process.env.PORT || 3000;

// Get __dirname equivalent in ES modules
// In CommonJS, __dirname is already available.
// If this code were to be run in an ES module context, the following would be needed:
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// However, since we are converting to CommonJS, we will use the existing __dirname.

// Initialize PostgreSQL Pool
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: {
    rejectUnauthorized: false // Required for some cloud PostgreSQL instances like Render
  }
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

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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
app.use('/api/availability', availabilityRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/group', groupRoutes);
app.use('/api/assign-tasks', assignTasksRoutes);
console.log('✅ API routes registered successfully');

// 🏠 Serve React frontend (static files) - AFTER API routes
app.use(express.static(path.join(__dirname, '../frontend/build')));

// API routes take precedence, then serve React app for all other routes
app.get('*', (req, res) => {
  // Check if it's an API route that doesn't exist
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }

  // Check if index.html exists before serving
  const indexPath = path.join(__dirname, '../frontend/build', 'index.html');
  const fs = require('fs');

  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    console.log('⚠️ Frontend build not found, serving fallback');
    res.status(503).send(`
      <html>
        <body>
          <h1>BroBoard</h1>
          <p>Frontend is building... Please wait and refresh in a moment.</p>
          <script>setTimeout(() => location.reload(), 5000);</script>
        </body>
      </html>
    `);
  }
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

  res.status(500).json({ error: 'Something went wrong!' });
});

// Import database initialization
const { initializeDatabase } = require('./models/database');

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
  await testConnection();
  await initializeDatabase();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 BroBoard Server running at http://0.0.0.0:${PORT}`);
    console.log(`📋 API endpoints available at http://0.0.0.0:${PORT}/api/`);
    console.log(`🌐 Frontend served at http://0.0.0.0:${PORT}`);
  });
}

startServer();