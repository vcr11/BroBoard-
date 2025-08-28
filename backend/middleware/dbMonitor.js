
const dbMonitor = (req, res, next) => {
  const startTime = Date.now();
  
  // Store original pool.query
  if (!global.pool._originalQuery) {
    global.pool._originalQuery = global.pool.query;
    
    global.pool.query = function(...args) {
      const queryStart = Date.now();
      
      const result = this._originalQuery.apply(this, args);
      
      // If it returns a promise
      if (result && typeof result.then === 'function') {
        return result.then(res => {
          const queryTime = Date.now() - queryStart;
          if (queryTime > 1000) { // Log slow queries
            console.warn(`🐌 Slow query (${queryTime}ms):`, args[0]);
          }
          return res;
        });
      }
      
      return result;
    };
  }
  
  res.on('finish', () => {
    const totalTime = Date.now() - startTime;
    if (totalTime > 2000) { // Log slow requests
      console.warn(`🐌 Slow request (${totalTime}ms): ${req.method} ${req.path}`);
    }
  });
  
  next();
};

module.exports = dbMonitor;
