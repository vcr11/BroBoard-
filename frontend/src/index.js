
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Initialize the React app
function initializeApp() {
  const container = document.getElementById('root');
  
  if (!container) {
    console.error('Failed to find the root element');
    return;
  }

  try {
    const root = createRoot(container);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
    console.log('✅ React app initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize React app:', error);
    container.innerHTML = `
      <div style="
        color: white; 
        padding: 20px; 
        text-align: center; 
        background: #1f2937; 
        min-height: 100vh; 
        display: flex; 
        align-items: center; 
        justify-content: center;
        flex-direction: column;
      ">
        <h1 style="font-size: 24px; margin-bottom: 16px;">⚠️ Application Error</h1>
        <p>Failed to load BroBoard. Please refresh the page.</p>
        <button 
          onclick="window.location.reload()" 
          style="
            margin-top: 16px; 
            padding: 8px 16px; 
            background: #059669; 
            color: white; 
            border: none; 
            border-radius: 8px; 
            cursor: pointer;
          "
        >
          Refresh Page
        </button>
      </div>
    `;
  }
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}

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
