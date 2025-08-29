
class RateLimiter {
  constructor() {
    this.requests = new Map(); // userId -> { count, resetTime }
    this.cleanup();
  }

  cleanup() {
    setInterval(() => {
      const now = Date.now();
      for (const [key, data] of this.requests.entries()) {
        if (data.resetTime < now) {
          this.requests.delete(key);
        }
      }
    }, 60000); // Cleanup every minute
  }

  createLimiter(maxRequests = 100, windowMs = 60000) {
    return (req, res, next) => {
      const key = req.user?.id || req.ip;
      const now = Date.now();
      
      let userData = this.requests.get(key);
      
      if (!userData || userData.resetTime < now) {
        userData = { count: 0, resetTime: now + windowMs };
        this.requests.set(key, userData);
      }
      
      userData.count++;
      
      if (userData.count > maxRequests) {
        return res.status(429).json({
          error: 'Too many requests',
          retryAfter: Math.ceil((userData.resetTime - now) / 1000)
        });
      }
      
      res.set({
        'X-RateLimit-Limit': maxRequests,
        'X-RateLimit-Remaining': Math.max(0, maxRequests - userData.count),
        'X-RateLimit-Reset': new Date(userData.resetTime).toISOString()
      });
      
      next();
    };
  }
}

const rateLimiter = new RateLimiter();

module.exports = {
  // Standard rate limiting
  standard: rateLimiter.createLimiter(100, 60000), // 100 requests per minute
  
  // Strict rate limiting for AI endpoints
  aiEndpoints: rateLimiter.createLimiter(20, 60000), // 20 AI requests per minute
  
  // Auth endpoints
  auth: rateLimiter.createLimiter(10, 60000), // 10 auth requests per minute
  
  // File uploads
  uploads: rateLimiter.createLimiter(5, 60000) // 5 uploads per minute
};
