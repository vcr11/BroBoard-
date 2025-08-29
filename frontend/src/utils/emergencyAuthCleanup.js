
// Emergency authentication cleanup utility
export const emergencyAuthCleanup = () => {
  console.log('🚨 Emergency auth cleanup initiated');
  
  // Clear all possible auth keys from both storages
  const authKeys = ['token', 'auth', 'user', 'jwt', 'access_token', 'refresh_token', 'authToken', 'userToken'];
  
  authKeys.forEach(key => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  
  // Force clear everything if any demo tokens are found
  let foundDemoToken = false;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const value = localStorage.getItem(key);
    if (value && (
      value === 'demo-token' || 
      value === 'test-token' || 
      value.startsWith('demo-') || 
      value.startsWith('test-') ||
      value.includes('demo') ||
      value.includes('test')
    )) {
      foundDemoToken = true;
      break;
    }
  }
  
  if (foundDemoToken) {
    console.log('🧹 Demo tokens detected, clearing ALL storage');
    localStorage.clear();
    sessionStorage.clear();
  }
  
  console.log('✅ Emergency auth cleanup completed');
  
  // Notify all components
  window.dispatchEvent(new CustomEvent('authReset'));
  window.dispatchEvent(new CustomEvent('tokenCleared'));
  
  return true;
};

// Manual cleanup function for console use
export const manualTokenCleanup = () => {
  console.log('🛠️ Manual token cleanup initiated');
  localStorage.clear();
  sessionStorage.clear();
  console.log('All storage cleared');
  window.location.reload();
};

// Make manual cleanup available globally for console access
window.clearAllTokens = manualTokenCleanup;

// Run cleanup immediately when this module loads
emergencyAuthCleanup();
