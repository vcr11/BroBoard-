
// Storage monitor to detect and block demo tokens
export const initStorageMonitor = () => {
  console.log('🔍 Initializing storage monitor');
  
  // Override localStorage.setItem to block demo tokens
  const originalSetItem = localStorage.setItem;
  localStorage.setItem = function(key, value) {
    console.log('🔍 localStorage.setItem called:', { key, value: value?.substring(0, 20) + '...' });
    
    if (value && (
      value === 'demo-token' || 
      value === 'test-token' || 
      value.startsWith('demo-') || 
      value.startsWith('test-') ||
      value.includes('demo') ||
      value.includes('test')
    )) {
      console.error('🚨 BLOCKED: Attempt to set demo token in localStorage:', { key, value });
      console.trace('Stack trace for demo token attempt:');
      return; // Block the operation
    }
    
    return originalSetItem.call(this, key, value);
  };

  // Override sessionStorage.setItem to block demo tokens
  const originalSessionSetItem = sessionStorage.setItem;
  sessionStorage.setItem = function(key, value) {
    console.log('🔍 sessionStorage.setItem called:', { key, value: value?.substring(0, 20) + '...' });
    
    if (value && (
      value === 'demo-token' || 
      value === 'test-token' || 
      value.startsWith('demo-') || 
      value.startsWith('test-') ||
      value.includes('demo') ||
      value.includes('test')
    )) {
      console.error('🚨 BLOCKED: Attempt to set demo token in sessionStorage:', { key, value });
      console.trace('Stack trace for demo token attempt:');
      return; // Block the operation
    }
    
    return originalSessionSetItem.call(this, key, value);
  };

  // Monitor any storage changes
  window.addEventListener('storage', (e) => {
    console.log('🔍 Storage event detected:', {
      key: e.key,
      oldValue: e.oldValue?.substring(0, 20) + '...',
      newValue: e.newValue?.substring(0, 20) + '...',
      storageArea: e.storageArea === localStorage ? 'localStorage' : 'sessionStorage'
    });
    
    if (e.newValue && (
      e.newValue === 'demo-token' || 
      e.newValue === 'test-token' || 
      e.newValue.startsWith('demo-') || 
      e.newValue.startsWith('test-')
    )) {
      console.error('🚨 Demo token detected in storage event, clearing:', e.key);
      localStorage.removeItem(e.key);
      sessionStorage.removeItem(e.key);
    }
  });

  console.log('✅ Storage monitor initialized');
};

export const logCurrentStorage = () => {
  console.log('🔍 Current storage state:', {
    localStorage: Object.keys(localStorage).reduce((acc, key) => {
      acc[key] = localStorage.getItem(key);
      return acc;
    }, {}),
    sessionStorage: Object.keys(sessionStorage).reduce((acc, key) => {
      acc[key] = sessionStorage.getItem(key);
      return acc;
    }, {}),
    timestamp: new Date().toISOString()
  });
};
