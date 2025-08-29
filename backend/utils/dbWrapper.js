
// Database query wrapper with connection error handling
const executeQuery = async (query, params = []) => {
  let retries = 5; // Increased retries for Neon
  
  while (retries >= 0) {
    try {
      const result = await global.pool.query(query, params);
      return result;
    } catch (error) {
      console.error(`Database query error (${retries} retries left):`, error.message);
      
      // Check if it's a connection error that should be retried
      const shouldRetry = (
        error.code === '57P01' || // Connection terminated (Neon compute sleep)
        error.code === 'ECONNRESET' || // Connection reset
        error.code === 'ENOTFOUND' || // DNS resolution failed
        error.code === 'ECONNREFUSED' || // Connection refused
        error.code === '08006' || // Connection failure
        error.message?.includes('terminating connection') ||
        error.message?.includes('connection is closed') ||
        error.message?.includes('server closed the connection') ||
        error.message?.includes('Connection terminated unexpectedly')
      );

      if (shouldRetry && retries > 0) {
        const delay = Math.min(Math.pow(2, 5-retries) * 1000, 10000); // Cap at 10 seconds
        console.log(`🔄 Retrying database query in ${delay/1000} seconds... (${5-retries+1}/5)`);
        retries--;
        
        // For Neon compute wake-up, wait a bit longer on first retry
        if (error.code === '57P01' && retries === 4) {
          await new Promise(resolve => setTimeout(resolve, 3000));
        } else {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
        continue;
      }
      
      throw error;
    }
  }
};

module.exports = { executeQuery };
