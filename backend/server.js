
// backend/server.js

import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';
import Database from '@replit/database';

import authRoutes from './routes/auth.js';
import availabilityRoutes from './routes/availability.js';
import taskRoutes from './routes/task.js';
import assignTasksRoutes from './routes/assignTasks.js';
import groupRoutes from './routes/group.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Replit Database
const db = new Database();
global.db = db; // Make it globally available

if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET environment variable is required');
  console.log('Please add a JWT secret to the Secrets tool');
  process.exit(1);
}

// Middlewares
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(morgan('dev'));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/assign', assignTasksRoutes);
app.use('/api/group', groupRoutes);

// Root Route (optional homepage/test route)
app.get('/', (req, res) => {
  res.send('🚀 BroBoard API is up and running!');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start Server with Replit Database
console.log('✅ Replit Database initialized');
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running at http://0.0.0.0:${PORT}`);
});
