
// Simple redirect to backend server
console.log('🔄 Starting BroBoard via index.js...');
console.log('📂 Changing to backend directory and starting server...');

const { spawn } = require('child_process');
const path = require('path');

// Change to backend directory and start the server
const backendPath = path.join(__dirname, 'backend');
const serverProcess = spawn('node', ['server.js'], {
  cwd: backendPath,
  stdio: 'inherit'
});

serverProcess.on('error', (error) => {
  console.error('❌ Failed to start backend server:', error);
});

serverProcess.on('close', (code) => {
  console.log(`📄 Backend server process exited with code ${code}`);
});
