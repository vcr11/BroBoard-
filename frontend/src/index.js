import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import './index.css';

// COMPLETE STORAGE CLEANUP - No caching, no persistence
const completeCleanup = () => {
  console.log('🧹 COMPLETE CLEANUP INITIATED');

  // Clear all storage completely
  localStorage.clear();
  sessionStorage.clear();

  // Clear all cookies
  document.cookie.split(";").forEach(function(c) { 
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
  });

  console.log('✅ Complete cleanup finished');
};

// Run complete cleanup first
completeCleanup();

const container = document.getElementById('root');
const root = createRoot(container);

// Properly wrap App with AuthProvider
root.render(
  <AuthProvider>
    <App />
  </AuthProvider>
);