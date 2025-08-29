import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import './index.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Root container not found');
}

// Clear any invalid tokens before starting the app
try {
  const existingToken = localStorage.getItem('broboard_auth_token');
  if (existingToken === 'demo-token' || (existingToken && existingToken.length <= 10)) {
    localStorage.removeItem('broboard_auth_token');
  }
} catch (error) {
  console.error('Error clearing invalid tokens:', error);
}

const root = createRoot(container);

root.render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);