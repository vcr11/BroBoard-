
// Auth utility functions
export const validateToken = (token) => {
  if (!token || token === 'null' || token === 'undefined' || token.trim() === '') {
    return false;
  }

  // Check JWT format (3 parts separated by dots)
  const parts = token.split('.');
  if (parts.length !== 3) {
    return false;
  }

  try {
    // Try to decode each part to ensure they're valid base64
    const header = JSON.parse(atob(parts[0]));
    const payload = JSON.parse(atob(parts[1]));
    
    // Basic JWT structure validation
    if (!header || !payload || !header.alg || !payload.exp) {
      return false;
    }
    
    // Check if token is expired
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      console.log('Token is expired');
      return false;
    }

    return true;
  } catch (error) {
    console.log('Token validation failed:', error.message);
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
