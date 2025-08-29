import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Global cleanup function for console access
window.forceClearAllAuth = () => {
  console.log('🚨 Force clearing all authentication data');
  localStorage.clear();
  sessionStorage.clear();
  console.log('✅ All data cleared, reloading...');
  window.location.reload();
};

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