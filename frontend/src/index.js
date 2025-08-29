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

// NUCLEAR CLEANUP - Clear everything before app starts
const nuclearCleanup = async () => {
  console.log('☢️ NUCLEAR CLEANUP INITIATED');
  
  // Clear all storage
  localStorage.clear();
  sessionStorage.clear();
  
  // Clear all cookies
  document.cookie.split(";").forEach(function(c) { 
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
  });
  
  // Clear service worker caches
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );
      console.log('✅ Service Worker caches cleared');
    } catch (error) {
      console.error('Error clearing service worker caches:', error);
    }
  }
  
  // Unregister service workers
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(registration => registration.unregister())
      );
      console.log('✅ Service Workers unregistered');
    } catch (error) {
      console.error('Error unregistering service workers:', error);
    }
  }
  
  // Clear IndexedDB
  if ('indexedDB' in window) {
    try {
      const databases = await indexedDB.databases();
      await Promise.all(
        databases.map(db => {
          const deleteReq = indexedDB.deleteDatabase(db.name);
          return new Promise((resolve, reject) => {
            deleteReq.onsuccess = () => resolve();
            deleteReq.onerror = () => reject(deleteReq.error);
          });
        })
      );
      console.log('✅ IndexedDB cleared');
    } catch (error) {
      console.error('Error clearing IndexedDB:', error);
    }
  }
  
  console.log('☢️ Nuclear cleanup completed');
};

// Run nuclear cleanup first
nuclearCleanup().then(() => {
  // Run blocking after cleanup
  blockDemoTokens();
  
  // Initialize storage monitoring
  initStorageMonitor();
  
  // Run emergency cleanup
  emergencyAuthCleanup();
});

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