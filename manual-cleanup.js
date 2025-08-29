console.log('🧹 Starting manual token cleanup...');
localStorage.clear();
sessionStorage.clear();
console.log('✅ All storage cleared');
console.log('🔄 Reloading page...');
window.location.reload();
