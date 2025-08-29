
// Database query wrapper with connection error handling
const executeQuery = async (query, params = []) => {
  let retries = 3; // Increased retries
  
  while (retries >= 0) {
    try {
      const result = await global.pool.query(query, params);
      return result;
    } catch (error) {
      console.error(`Database query error (${retries} retries left):`, error.message);
      
      // Check if it's a connection error that should be retried
      const shouldRetry = (
        error.code === '57P01' || // Connection terminated
        error.code === 'ECONNRESET' || // Connection reset
        error.code === 'ENOTFOUND' || // DNS resolution failed
        error.code === 'ECONNREFUSED' || // Connection refused
        error.message?.includes('terminating connection') ||
        error.message?.includes('connection is closed') ||
        error.message?.includes('server closed the connection')
      );

      if (shouldRetry && retries > 0) {
        console.log(`🔄 Retrying database query in ${Math.pow(2, 3-retries)} seconds... (${3-retries+1}/3)`);
        retries--;
        // Exponential backoff: 1s, 2s, 4s
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, 3-retries-1) * 1000));
        continue;
      }
      
      throw error;
    }
  }
};

module.exports = { executeQuery };
