
// Nuclear cleanup for demo token issues
console.log('🚨 NUCLEAR CLEANUP INITIATED');

// Clear all storage
localStorage.clear();
sessionStorage.clear();

// Clear all cookies
document.cookie.split(";").forEach(function(c) { 
  document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
});

// Clear IndexedDB if it exists
if ('indexedDB' in window) {
  indexedDB.databases().then(databases => {
    databases.forEach(db => {
      indexedDB.deleteDatabase(db.name);
    });
  });
}

// Clear service worker cache
if ('caches' in window) {
  caches.keys().then(names => {
    names.forEach(name => {
      caches.delete(name);
    });
  });
}

console.log('☢️ Nuclear cleanup complete, reloading...');

// Force reload
setTimeout(() => {
  window.location.href = window.location.origin;
}, 500);
