
// Simple auth utilities
export const isValidToken = (token) => {
  return token && typeof token === 'string' && token.length > 0;
};

export const formatToken = (token) => {
  if (!isValidToken(token)) {
    return null;
  }
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
};

export const clearAuthState = () => {
  console.log('Auth state cleared');
};
