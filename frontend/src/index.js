
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Initialize toast function globally
window.showToast = (message, type = 'info') => {
  // Simple console log for now - can be enhanced with a proper toast library
  console.log(`${type.toUpperCase()}: ${message}`);
  
  // You can replace this with react-toastify or any other toast library
  const event = new CustomEvent('showToast', {
    detail: { message, type }
  });
  window.dispatchEvent(event);
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
