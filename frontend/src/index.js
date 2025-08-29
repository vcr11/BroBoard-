import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// IMMEDIATE demo token cleanup - runs before anything else
console.log('🚨 EMERGENCY: Clearing all demo tokens before app starts');
const clearAllDemoTokens = () => {
  // Force clear specific token keys first
  localStorage.removeItem('token');
  sessionStorage.removeItem('token');
  localStorage.removeItem('authToken');
  sessionStorage.removeItem('authToken');
  
  // Clear localStorage
  Object.keys(localStorage).forEach(key => {
    const value = localStorage.getItem(key);
    if (value && (
      value === 'demo-token' || 
      value === 'test-token' || 
      value.includes('demo') ||
      value.includes('test') ||
      value.startsWith('demo-') ||
      value.startsWith('test-') ||
      key.includes('demo') ||
      key.includes('test')
    )) {
      console.log('🧹 Removing demo data:', key, '=', value);
      localStorage.removeItem(key);
    }
  });
  
  // Clear sessionStorage
  Object.keys(sessionStorage).forEach(key => {
    const value = sessionStorage.getItem(key);
    if (value && (
      value === 'demo-token' || 
      value === 'test-token' || 
      value.includes('demo') ||
      value.includes('test') ||
      value.startsWith('demo-') ||
      value.startsWith('test-') ||
      key.includes('demo') ||
      key.includes('test')
    )) {
      console.log('🧹 Removing session demo data:', key, '=', value);
      sessionStorage.removeItem(key);
    }
  });
  
  // Double-check and nuclear option
  const tokenCheck = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (tokenCheck && (tokenCheck === 'demo-token' || tokenCheck.includes('demo') || tokenCheck.includes('test'))) {
    console.log('🧹 NUCLEAR CLEANUP: Clearing ALL storage due to demo token');
    localStorage.clear();
    sessionStorage.clear();
  }
};

// Run cleanup immediately
clearAllDemoTokens();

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