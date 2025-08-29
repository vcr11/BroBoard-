
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Initialize the React app with better error handling
function initializeApp() {
  const container = document.getElementById('root');
  
  if (!container) {
    console.error('Failed to find the root element');
    return;
  }

  try {
    // Clear any existing content
    container.innerHTML = '';
    
    // Create root with error boundary
    const root = createRoot(container);
    
    // Render without StrictMode to avoid potential context issues
    root.render(<App />);
    
    console.log('✅ React app initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize React app:', error);
    
    // Fallback error display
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
        font-family: 'Inter', sans-serif;
      ">
        <h1 style="font-size: 24px; margin-bottom: 16px; color: #ef4444;">⚠️ Application Error</h1>
        <p style="margin-bottom: 8px;">Failed to load BroBoard.</p>
        <p style="margin-bottom: 16px; color: #94a3b8; font-size: 14px;">Error: ${error.message}</p>
        <button 
          onclick="window.location.reload()" 
          style="
            margin-top: 16px; 
            padding: 12px 24px; 
            background: linear-gradient(135deg, #059669 0%, #047857 100%); 
            color: white; 
            border: none; 
            border-radius: 8px; 
            cursor: pointer;
            font-weight: 600;
            transition: all 0.2s ease;
          "
          onmouseover="this.style.transform='translateY(-2px)'"
          onmouseout="this.style.transform='translateY(0)'"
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
