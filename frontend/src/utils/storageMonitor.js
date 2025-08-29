
// Storage monitoring utilities

export const logCurrentStorage = () => {
  console.log('📦 Current Storage State:');
  console.log('localStorage items:', localStorage.length);
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const value = localStorage.getItem(key);
    console.log(`  ${key}: ${value}`);
  }
  
  console.log('sessionStorage items:', sessionStorage.length);
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    const value = sessionStorage.getItem(key);
    console.log(`  ${key}: ${value}`);
  }
};

export const initStorageMonitor = () => {
  console.log('🔍 Storage monitor initialized');
  
  // Monitor localStorage changes
  const originalSetItem = localStorage.setItem;
  localStorage.setItem = function(key, value) {
    console.log(`📝 localStorage.setItem: ${key} = ${value}`);
    originalSetItem.apply(this, arguments);
  };
  
  const originalRemoveItem = localStorage.removeItem;
  localStorage.removeItem = function(key) {
    console.log(`🗑️ localStorage.removeItem: ${key}`);
    originalRemoveItem.apply(this, arguments);
  };
  
  const originalClear = localStorage.clear;
  localStorage.clear = function() {
    console.log('🧹 localStorage.clear called');
    originalClear.apply(this, arguments);
  };
};

export const detectDemoTokens = () => {
  const problematicItems = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const value = localStorage.getItem(key);
    
    if (value && (
      value === 'demo-token' || 
      value === 'test-token' || 
      value.includes('demo') || 
      value.includes('test')
    )) {
      problematicItems.push({ key, value });
    }
  }
  
  return problematicItems;
};
