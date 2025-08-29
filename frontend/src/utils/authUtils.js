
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
    // Try to decode the payload to ensure it's valid base64
    const payload = JSON.parse(atob(parts[1]));
    
    // Check if token is expired
    if (payload.exp && Date.now() >= payload.exp * 1000) {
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
