
const Redis = require('ioredis');

class CacheService {
  constructor() {
    this.redis = null;
    this.isConnected = false;
    this.init();
  }

  async init() {
    try {
      // Initialize Redis connection
      this.redis = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        retryDelayOnFailover: 100,
        enableReadyCheck: false,
        maxRetriesPerRequest: null,
        lazyConnect: true,
        // Fallback to memory cache if Redis is not available
        connectTimeout: 5000,
        commandTimeout: 3000
      });

      this.redis.on('connect', () => {
        console.log('✅ Redis connected successfully');
        this.isConnected = true;
      });

      this.redis.on('error', (err) => {
        console.log('⚠️ Redis connection failed, falling back to memory cache:', err.message);
        this.isConnected = false;
      });

      this.redis.on('close', () => {
        console.log('⚠️ Redis connection closed, falling back to memory cache');
        this.isConnected = false;
      });

      // Try to connect
      await this.redis.connect();
    } catch (error) {
      console.log('⚠️ Redis initialization failed, using memory cache:', error.message);
      this.isConnected = false;
    }
  }

  // Memory cache fallback
  memoryCache = new Map();

  async get(key) {
    try {
      if (this.isConnected && this.redis) {
        const value = await this.redis.get(key);
        return value ? JSON.parse(value) : null;
      } else {
        // Fallback to memory cache
        const cached = this.memoryCache.get(key);
        if (cached && cached.expiry > Date.now()) {
          return cached.data;
        }
        this.memoryCache.delete(key);
        return null;
      }
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async set(key, value, ttlSeconds = 300) {
    try {
      if (this.isConnected && this.redis) {
        await this.redis.setex(key, ttlSeconds, JSON.stringify(value));
      } else {
        // Fallback to memory cache
        this.memoryCache.set(key, {
          data: value,
          expiry: Date.now() + (ttlSeconds * 1000)
        });
      }
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }

  async del(key) {
    try {
      if (this.isConnected && this.redis) {
        await this.redis.del(key);
      } else {
        this.memoryCache.delete(key);
      }
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }

  async flush() {
    try {
      if (this.isConnected && this.redis) {
        await this.redis.flushall();
      } else {
        this.memoryCache.clear();
      }
      return true;
    } catch (error) {
      console.error('Cache flush error:', error);
      return false;
    }
  }

  // Cache keys generator
  keys = {
    user: (id) => `user:${id}`,
    userTasks: (userId) => `user:${userId}:tasks`,
    groupUsers: (groupCode) => `group:${groupCode}:users`,
    groupTasks: (groupCode) => `group:${groupCode}:tasks`,
    availability: (userId) => `user:${userId}:availability`,
    task: (id) => `task:${id}`
  };

  // Cache invalidation helpers
  async invalidateUserCache(userId) {
    await Promise.all([
      this.del(this.keys.user(userId)),
      this.del(this.keys.userTasks(userId)),
      this.del(this.keys.availability(userId))
    ]);
  }

  async invalidateGroupCache(groupCode) {
    await Promise.all([
      this.del(this.keys.groupUsers(groupCode)),
      this.del(this.keys.groupTasks(groupCode))
    ]);
  }

  // Cleanup expired memory cache entries
  cleanupMemoryCache() {
    const now = Date.now();
    for (const [key, value] of this.memoryCache.entries()) {
      if (value.expiry <= now) {
        this.memoryCache.delete(key);
      }
    }
  }
}

// Singleton instance
const cacheService = new CacheService();

// Cleanup memory cache every 5 minutes
setInterval(() => {
  cacheService.cleanupMemoryCache();
}, 5 * 60 * 1000);

module.exports = cacheService;
