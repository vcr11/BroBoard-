
// Simple auth utilities without storage manipulation
export const isValidToken = (token) => {
  return token && 
         typeof token === 'string' && 
         token !== 'demo-token' && 
         token.length > 10;
};

export const formatToken = (token) => {
  if (!isValidToken(token)) {
    return null;
  }
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
};

export const clearAuthState = () => {
  // Just a utility function - actual clearing handled in context
  console.log('Auth state cleared');
};
