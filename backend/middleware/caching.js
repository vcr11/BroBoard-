
class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.expiry = new Map();
    
    // Clean expired entries every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  set(key, value, ttlSeconds = 300) {
    this.cache.set(key, value);
    this.expiry.set(key, Date.now() + (ttlSeconds * 1000));
  }

  get(key) {
    if (this.expiry.get(key) < Date.now()) {
      this.delete(key);
      return null;
    }
    return this.cache.get(key);
  }

  delete(key) {
    this.cache.delete(key);
    this.expiry.delete(key);
  }

  cleanup() {
    const now = Date.now();
    for (const [key, expireTime] of this.expiry.entries()) {
      if (expireTime < now) {
        this.delete(key);
      }
    }
  }

  // Cache database queries
  async query(queryKey, queryFn, ttlSeconds = 60) {
    const cached = this.get(queryKey);
    if (cached) {
      return cached;
    }

    const result = await queryFn();
    this.set(queryKey, result, ttlSeconds);
    return result;
  }
}

const cache = new MemoryCache();

// Middleware for caching API responses
const cacheMiddleware = (ttlSeconds = 60) => {
  return (req, res, next) => {
    const key = `${req.method}:${req.originalUrl}:${req.user?.id || 'anonymous'}`;
    const cached = cache.get(key);
    
    if (cached) {
      return res.json(cached);
    }

    const originalJson = res.json;
    res.json = function(data) {
      cache.set(key, data, ttlSeconds);
      originalJson.call(this, data);
    };

    next();
  };
};

module.exports = { cache, cacheMiddleware };
