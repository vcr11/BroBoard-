
const cacheService = require('../services/cacheService');

// Generic cache middleware
const cacheMiddleware = (keyGenerator, ttl = 300) => {
  return async (req, res, next) => {
    try {
      const key = typeof keyGenerator === 'function' ? keyGenerator(req) : keyGenerator;
      
      const cachedData = await cacheService.get(key);
      
      if (cachedData) {
        console.log(`✅ Cache hit: ${key}`);
        return res.json({
          success: true,
          ...cachedData,
          _cached: true
        });
      }
      
      console.log(`🔍 Cache miss: ${key}`);
      
      // Store original res.json
      const originalJson = res.json;
      
      // Override res.json to cache the response
      res.json = function(data) {
        // Only cache successful responses
        if (data.success) {
          cacheService.set(key, data, ttl).catch(err => {
            console.error('Cache set error:', err);
          });
        }
        
        // Call original res.json
        originalJson.call(this, data);
      };
      
      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      next();
    }
  };
};

// Specific cache middlewares
const cacheUserTasks = cacheMiddleware(
  (req) => cacheService.keys.userTasks(req.user._id || req.user.id),
  120 // 2 minutes
);

const cacheGroupTasks = cacheMiddleware(
  (req) => cacheService.keys.groupTasks(req.user.group_code),
  300 // 5 minutes
);

const cacheGroupUsers = cacheMiddleware(
  (req) => cacheService.keys.groupUsers(req.user.group_code),
  600 // 10 minutes
);

const cacheUserAvailability = cacheMiddleware(
  (req) => cacheService.keys.availability(req.user._id || req.user.id),
  180 // 3 minutes
);

module.exports = {
  cacheMiddleware,
  cacheUserTasks,
  cacheGroupTasks,
  cacheGroupUsers,
  cacheUserAvailability
};
