
// Emergency authentication cleanup utility
export const emergencyAuthCleanup = () => {
  console.log('🚨 Emergency auth cleanup initiated');
  
  // Clear all possible auth keys
  const authKeys = ['token', 'auth', 'user', 'jwt', 'access_token', 'refresh_token'];
  authKeys.forEach(key => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  
  // Clear all localStorage if needed
  const currentToken = localStorage.getItem('token');
  if (currentToken && (
    currentToken === 'demo-token' || 
    currentToken === 'test-token' || 
    currentToken.startsWith('demo-') || 
    currentToken.startsWith('test-')
  )) {
    localStorage.clear();
    sessionStorage.clear();
  }
  
  console.log('✅ Emergency auth cleanup completed');
  
  // Notify all components
  window.dispatchEvent(new CustomEvent('authReset'));
  window.dispatchEvent(new CustomEvent('tokenCleared'));
  
  return true;
};

// Run cleanup immediately when this module loads
emergencyAuthCleanup();
