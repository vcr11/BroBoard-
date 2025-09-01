// Load environment variables first
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');

const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 5000;

console.log('🚀 Starting BroBoard Server (Simple)...');

app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://0.0.0.0:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Simple API routes for connectivity test
app.get('/api/test', (req, res) => {
  res.json({ message: 'BroBoard API is working!', timestamp: new Date().toISOString(), port: PORT });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', timestamp: new Date().toISOString(), database: 'not connected (simplified mode)' });
});

// Serve React build if available
const buildPath = path.join(__dirname, '../frontend/build');
app.use(express.static(buildPath));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, error: 'API route not found' });
  }
  const indexPath = path.join(buildPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.status(200).send(`
        <html>
          <head><title>BroBoard - Backend Running</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px; background: #1f2937; color: white;">
            <h1>✅ Backend running on port ${PORT}</h1>
            <p>Frontend dev server should be at <a style="color:#60a5fa" href="http://localhost:3000">http://localhost:3000</a></p>
            <p>Test API: <a style="color:#60a5fa" href="/api/test">/api/test</a></p>
            <p>Health: <a style="color:#60a5fa" href="/api/health">/api/health</a></p>
          </body>
        </html>
      `);
    }
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 BroBoard Backend (Simple) running on http://localhost:${PORT}`);
});
