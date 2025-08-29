import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Simple cleanup on app start
if (typeof window !== 'undefined') {
  const token = localStorage.getItem('token');
  if (!token || token === 'demo-token' || token === 'test-token' || token.length < 10) {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
  }
}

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