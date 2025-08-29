import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { initStorageMonitor } from './utils/storageMonitor';
import { emergencyAuthCleanup } from './utils/emergencyAuthCleanup';
import './index.css';

// AGGRESSIVE DEMO TOKEN BLOCKING
const blockDemoTokens = () => {
  console.log('🚨 AGGRESSIVE DEMO TOKEN BLOCKING ACTIVATED');

  // Override ALL possible ways demo tokens can be set
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (value === 'demo-token' || value === 'test-token' || 
        (typeof value === 'string' && (value.startsWith('demo-') || value.startsWith('test-')))) {
      console.error('🚨 BLOCKED DEMO TOKEN ATTEMPT:', { key, value, stack: new Error().stack });
      throw new Error('Demo tokens are not allowed');
    }
    return originalSetItem.call(this, key, value);
  };

  // Block any existing demo tokens
  setInterval(() => {
    const token = localStorage.getItem('token');
    if (token === 'demo-token') {
      console.error('🚨 FOUND PERSISTENT DEMO TOKEN, CLEARING EVERYTHING');
      localStorage.clear();
      sessionStorage.clear();
      window.location.reload();
    }
  }, 100); // Check every 100ms
};

// Run blocking before anything else
blockDemoTokens();

// Initialize storage monitoring before anything else
initStorageMonitor();

// Run emergency cleanup on startup
emergencyAuthCleanup();

const container = document.getElementById('root');
const root = createRoot(container);

root.render(<App />);

// Register service worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('✅ Service Worker registered:', registration);
      })
      .catch((registrationError) => {
        console.log('❌ Service Worker registration failed:', registrationError);
      });
  });
}