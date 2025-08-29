// Auth utility functions
export const validateToken = (token) => {
  if (!token || typeof token !== 'string') {
    return false;
  }

  // Check for demo/test tokens
  if (token === 'demo-token' || token === 'test-token' || token.startsWith('demo-') || token.startsWith('test-')) {
    console.log('Demo token detected in validation, marking as invalid');
    return false;
  }

  // Check if token looks like a JWT (has 3 parts separated by dots)
  const parts = token.split('.');
  if (parts.length !== 3) {
    return false;
  }

  try {
    // Try to decode the payload to see if it's valid JSON
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));

    // Check if token has expired
    if (payload.exp && payload.exp < Date.now() / 1000) {
      return false;
    }

    return true;
  } catch (error) {
    return false;
  }
};

export const cleanupInvalidTokens = () => {
  const token = localStorage.getItem('token');
  if (token && !validateToken(token)) {
    console.warn('Found invalid token in localStorage, removing...');
    localStorage.removeItem('token');
    return true; // Indicates cleanup was performed
  }
  return false;
};

export const clearAllAuthData = () => {
  localStorage.removeItem('token');
  console.log('All authentication data cleared');
};

export const forceAuthReset = () => {
  // Clear all possible auth-related localStorage keys
  const authKeys = ['token', 'user', 'auth', 'jwt'];
  authKeys.forEach(key => {
    localStorage.removeItem(key);
  });

  // Clear session storage as well
  sessionStorage.clear();

  console.log('Forced authentication reset completed');

  // Dispatch event to notify components
  window.dispatchEvent(new CustomEvent('authReset'));
};