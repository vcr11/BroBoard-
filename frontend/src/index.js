
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Wait for DOM to be ready
function initializeApp() {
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
    return;
  }

  // Ensure React hooks are available
  if (!React.useState || !React.useEffect || !React.useContext) {
    console.error('React hooks not available');
    document.body.innerHTML = `
      <div style="display: flex; justify-content: center; align-items: center; height: 100vh; background: #1f2937; color: white; font-family: Arial, sans-serif;">
        <div style="text-align: center;">
          <h1>Loading Error</h1>
          <p>React hooks not available</p>
          <button onclick="window.location.reload()" style="padding: 10px 20px; background: #2563eb; color: white; border: none; border-radius: 5px; cursor: pointer;">
            Refresh Page
          </button>
        </div>
      </div>
    `;
    return;
  }

  const container = document.getElementById('root');

  if (!container) {
    throw new Error('Root container not found');
  }

  // Initialize the app with error boundary
  try {
    const root = createRoot(container);
    
    // Wrap in additional error handling
    const SafeApp = () => {
      try {
        return React.createElement(App);
      } catch (error) {
        console.error('App rendering error:', error);
        return React.createElement('div', {
          style: {
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            background: '#1f2937',
            color: 'white',
            fontFamily: 'Arial, sans-serif'
          }
        }, React.createElement('div', {
          style: { textAlign: 'center' }
        }, [
          React.createElement('h1', { key: 'title' }, 'Application Error'),
          React.createElement('p', { key: 'message' }, 'Failed to render the application'),
          React.createElement('button', {
            key: 'button',
            onClick: () => window.location.reload(),
            style: {
              padding: '10px 20px',
              background: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }
          }, 'Refresh Page')
        ]));
      }
    };
    
    root.render(
      React.createElement(React.StrictMode, null,
        React.createElement(SafeApp)
      )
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

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
