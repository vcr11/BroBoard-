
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
  // Disable monitoring to prevent excessive calls
  console.log('🔍 Storage monitor disabled to prevent browser API limits');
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
