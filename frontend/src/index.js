
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
  const container = document.getElementById('root');
  
  if (!container) {
    console.error('Failed to find the root element');
    return;
  }

  // Clear any existing content
  container.innerHTML = '';
  
  try {
    const root = createRoot(container);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
    console.log('React app initialized successfully');
  } catch (error) {
    console.error('Failed to initialize React app:', error);
    container.innerHTML = '<div style="color: white; padding: 20px; text-align: center;">Failed to load application. Please refresh the page.</div>';
  }
});

// Fallback if DOMContentLoaded already fired
if (document.readyState === 'loading') {
  // DOMContentLoaded has not fired yet
} else {
  // DOMContentLoaded has already fired
  const container = document.getElementById('root');
  if (container && !container.hasChildNodes()) {
    try {
      const root = createRoot(container);
      root.render(
        <React.StrictMode>
          <App />
        </React.StrictMode>
      );
      console.log('React app initialized successfully (fallback)');
    } catch (error) {
      console.error('Failed to initialize React app (fallback):', error);
    }
  }
}

// Register service worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered: ', registration);
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}
