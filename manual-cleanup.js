
// EMERGENCY DEMO TOKEN CLEANUP SCRIPT
// Copy and paste this entire script into your browser console and press Enter

console.log('🚨 Starting NUCLEAR demo token cleanup...');

// Clear localStorage
console.log('🧹 Clearing localStorage...');
localStorage.clear();

// Clear sessionStorage  
console.log('🧹 Clearing sessionStorage...');
sessionStorage.clear();

// Clear all cookies
console.log('🧹 Clearing cookies...');
document.cookie.split(";").forEach(function(c) { 
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
});

// Clear IndexedDB
console.log('🧹 Clearing IndexedDB...');
if ('indexedDB' in window) {
    indexedDB.databases().then(databases => {
        databases.forEach(db => {
            indexedDB.deleteDatabase(db.name);
        });
    });
}

// Clear service worker cache
console.log('🧹 Clearing service worker cache...');
if ('caches' in window) {
    caches.keys().then(names => {
        names.forEach(name => {
            caches.delete(name);
        });
    });
}

console.log('✅ NUCLEAR cleanup completed');
console.log('🔄 Reloading page in 2 seconds...');

setTimeout(() => {
    window.location.reload(true); // Force reload from server
}, 2000);
// Manual cleanup script - paste this into browser console if needed
function forceCleanAllTokens() {
  console.log('🚨 FORCE CLEANING ALL TOKENS');
  
  // Clear all storage
  localStorage.clear();
  sessionStorage.clear();
  
  // Clear cookies (if any)
  document.cookie.split(";").forEach(function(c) { 
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
  });
  
  console.log('✅ All data cleared');
  console.log('🔄 Reloading page...');
  window.location.reload();
}

// Run it
forceCleanAllTokens();
