
// Database query wrapper with connection error handling
const executeQuery = async (query, params = []) => {
  let retries = 2;
  
  while (retries >= 0) {
    try {
      const result = await global.pool.query(query, params);
      return result;
    } catch (error) {
      console.error(`Database query error (${retries} retries left):`, error.message);
      
      // Check if it's a connection error
      if ((error.code === '57P01' || error.code === 'ECONNRESET' || error.message.includes('terminating connection')) && retries > 0) {
        console.log('Retrying database query...');
        retries--;
        // Wait a bit before retrying
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }
      
      throw error;
    }
  }
};

module.exports = { executeQuery };
