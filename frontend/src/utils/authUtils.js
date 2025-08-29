
// Authentication utility functions

export const forceAuthReset = () => {
  console.log('🔄 Force auth reset initiated');
  
  // Prevent multiple calls within short timeframe
  if (window.authResetInProgress) {
    console.log('⚠️ Auth reset already in progress, skipping');
    return;
  }
  
  window.authResetInProgress = true;
  
  try {
    // Clear all localStorage items
    localStorage.clear();
    
    // Clear all sessionStorage items
    sessionStorage.clear();
    
    // Clear cookies (simplified to prevent loops)
    document.cookie.split(";").forEach(function(c) { 
      document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
    });
    
    console.log('✅ Auth reset completed');
  } finally {
    // Reset flag after a delay
    setTimeout(() => {
      window.authResetInProgress = false;
    }, 1000);
  }
};

export const clearDemoTokens = () => {
  console.log('🧹 Clearing demo tokens');
  
  const token = localStorage.getItem('token');
  if (token === 'demo-token' || token === 'test-token' || 
      (token && (token.startsWith('demo-') || token.startsWith('test-')))) {
    console.log('🚨 Demo token found, clearing storage');
    localStorage.clear();
    sessionStorage.clear();
    return true;
  }
  
  return false;
};

export const isValidToken = (token) => {
  if (!token) return false;
  if (token === 'demo-token' || token === 'test-token') return false;
  if (token.startsWith('demo-') || token.startsWith('test-')) return false;
  return true;
};
