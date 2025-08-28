const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { fileURLToPath } = require('url');
const morgan = require('morgan'); // Imported morgan for logging
const Database = require('@replit/database'); // Imported Database

// Import routes
const authRoutes = require('./routes/auth.js');
const availabilityRoutes = require('./routes/availability.js');
const taskRoutes = require('./routes/task.js');
const groupRoutes = require('./routes/group.js');
const assignTasksRoutes = require('./routes/assignTasks.js');

// Import database
// import { userDB } from './models/database.js'; // This line seems to be from a different context, keeping original imports

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Get __dirname equivalent in ES modules
// In CommonJS, __dirname is already available.
// If this code were to be run in an ES module context, the following would be needed:
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// However, since we are converting to CommonJS, we will use the existing __dirname.

// Initialize Replit Database
const db = new Database();
global.db = db; // Make it globally available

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

// 📊 API Routes (MUST be before static file serving)
console.log('🔗 Registering API routes...');
app.use('/api/auth', authRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/group', groupRoutes);
app.use('/api/assign-tasks', assignTasksRoutes);
console.log('✅ API routes registered successfully');

// Debug middleware to log all API requests
app.use('/api/*', (req, res, next) => {
  console.log(`📡 API Request: ${req.method} ${req.path}`);
  next();
});

// Test route to verify API is working
app.get('/api/test', (req, res) => {
  res.json({ message: 'API is working!', timestamp: new Date().toISOString() });
});

// Import and use API routes
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/task');
const availabilityRoutes = require('./routes/availability');
const groupRoutes = require('./routes/group');
const assignTasksRoutes = require('./routes/assignTasks');

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/group', groupRoutes);
app.use('/api/assign-tasks', assignTasksRoutes);

// 🏠 Serve React frontend (static files) - AFTER API routes
app.use(express.static(path.join(__dirname, '../frontend/build')));

// API routes take precedence, then serve React app for all other routes
app.get('*', (req, res) => {
  // Check if it's an API route that doesn't exist
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }

  // Serve React app for all non-API routes
  res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server on 0.0.0.0 to be accessible
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
  console.log(`📱 Frontend served from: ${path.join(__dirname, '../frontend/build')}`);
  console.log(`🔌 API endpoints available at /api/*`);
}); 'Route not found' });
});


// 🗄️ Initialize Database
async function initializeDatabase() {
  try {
    // Test database connection
    await db.set('test-connection', 'success');
    const testResult = await db.get('test-connection');
    if (testResult === 'success') {
      console.log('✅ Database connection successful');
      await db.delete('test-connection');
    }
  } catch (error) {
    console.error('❌ Database connection failed:', error);
  }
}

// 🚀 Start Server with Database
async function startServer() {
  await initializeDatabase();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 BroBoard Server running at http://0.0.0.0:${PORT}`);
    console.log(`📋 API endpoints available at http://0.0.0.0:${PORT}/api/`);
    console.log(`🌐 Frontend served at http://0.0.0.0:${PORT}`);
  });
}

startServer();