
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Enhanced error handling for React initialization
if (typeof React === 'undefined') {
  console.error('React is not defined');
  document.body.innerHTML = `
    <div style="display: flex; justify-content: center; align-items: center; height: 100vh; background: #1f2937; color: white; font-family: Arial, sans-serif;">
      <div style="text-align: center;">
        <h1>Loading Error</h1>
        <p>React library failed to load</p>
        <button onclick="window.location.reload()" style="padding: 10px 20px; background: #2563eb; color: white; border: none; border-radius: 5px; cursor: pointer;">
          Refresh Page
        </button>
      </div>
    </div>
  `;
} else {
  const container = document.getElementById('root');

  if (!container) {
    throw new Error('Root container not found');
  }

  // Initialize the app with error boundary
  try {
    const root = createRoot(container);
    
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  } catch (error) {
    console.error('Failed to render app:', error);
    container.innerHTML = `
      <div style="display: flex; justify-content: center; align-items: center; height: 100vh; background: #1f2937; color: white; font-family: Arial, sans-serif;">
        <div style="text-align: center;">
          <h1>Application Error</h1>
          <p>Failed to initialize the application</p>
          <button onclick="window.location.reload()" style="padding: 10px 20px; background: #2563eb; color: white; border: none; border-radius: 5px; cursor: pointer;">
            Refresh Page
          </button>
        </div>
      </div>
    `;
  }
}
