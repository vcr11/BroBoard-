const CACHE_NAME = 'broboard-v1.0.0';
const DYNAMIC_CACHE_NAME = 'broboard-dynamic-v1.0.0';

// Advanced caching strategies
const CACHE_STRATEGIES = {
  CACHE_FIRST: 'cache-first',
  NETWORK_FIRST: 'network-first',
  STALE_WHILE_REVALIDATE: 'stale-while-revalidate',
  NETWORK_ONLY: 'network-only',
  CACHE_ONLY: 'cache-only'
};

// Resources to cache immediately
const STATIC_ASSETS = [
  '/',
  '/static/js/main.js',
  '/static/css/main.css',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'
];

// API routes with specific caching strategies
const API_CACHE_STRATEGIES = {
  '/api/tasks': CACHE_STRATEGIES.STALE_WHILE_REVALIDATE,
  '/api/expenses': CACHE_STRATEGIES.STALE_WHILE_REVALIDATE,
  '/api/ai-analytics': CACHE_STRATEGIES.NETWORK_FIRST,
  '/api/auth': CACHE_STRATEGIES.NETWORK_ONLY
};

// Advanced service worker with ML-based caching
class AdvancedServiceWorker {
  constructor() {
    this.cacheStrategy = new Map();
    this.offlineQueue = [];
    this.syncInProgress = false;
  }

  async install() {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_ASSETS);

    // Predictive caching based on user patterns
    await this.predictiveCache();

    self.skipWaiting();
  }

  async activate() {
    // Clean up old caches
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter(name => name !== CACHE_NAME && name !== DYNAMIC_CACHE_NAME)
        .map(name => caches.delete(name))
    );

    await clients.claim();
  }

  async handleFetch(event) {
    const { request } = event;
    const url = new URL(request.url);

    // Determine caching strategy
    const strategy = this.getCacheStrategy(url.pathname);

    switch (strategy) {
      case CACHE_STRATEGIES.CACHE_FIRST:
        return await this.cacheFirst(request);
      case CACHE_STRATEGIES.NETWORK_FIRST:
        return await this.networkFirst(request);
      case CACHE_STRATEGIES.STALE_WHILE_REVALIDATE:
        return await this.staleWhileRevalidate(request);
      case CACHE_STRATEGIES.NETWORK_ONLY:
        return await this.networkOnly(request);
      case CACHE_STRATEGIES.CACHE_ONLY:
        return await this.cacheOnly(request);
      default:
        return await this.staleWhileRevalidate(request);
    }
  }

  async cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      await this.updateCache(request, response.clone());
      return response;
    } catch (error) {
      return await this.fallbackResponse(request);
    }
  }

  async networkFirst(request) {
    try {
      const response = await fetch(request);
      await this.updateCache(request, response.clone());
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      return await this.fallbackResponse(request);
    }
  }

  async staleWhileRevalidate(request) {
    const cached = await caches.match(request);
    const networkResponse = fetch(request).then(response => {
      this.updateCache(request, response.clone());
      return response;
    }).catch(() => null);

    return cached || await networkResponse || await this.fallbackResponse(request);
  }

  // Intelligent offline queue management
  async handleOfflineRequest(request) {
    if (request.method === 'GET') return;

    const requestData = {
      url: request.url,
      method: request.method,
      headers: Object.fromEntries(request.headers.entries()),
      body: await request.text(),
      timestamp: Date.now(),
      retries: 0
    };

    this.offlineQueue.push(requestData);
    await this.storeOfflineQueue();

    // Return optimistic response
    return new Response(JSON.stringify({ 
      success: true, 
      offline: true, 
      queued: true 
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Background sync for offline actions
  async handleBackgroundSync() {
    if (this.syncInProgress) return;

    this.syncInProgress = true;
    const queue = await this.getOfflineQueue();

    for (const request of queue) {
      try {
        const response = await fetch(request.url, {
          method: request.method,
          headers: request.headers,
          body: request.body
        });

        if (response.ok) {
          await this.removeFromQueue(request);
          await this.notifyClient('sync-success', request);
        } else if (request.retries < 3) {
          request.retries++;
          request.nextRetry = Date.now() + (request.retries * 60000); // Exponential backoff
        } else {
          await this.removeFromQueue(request);
          await this.notifyClient('sync-failed', request);
        }
      } catch (error) {
        if (request.retries < 3) {
          request.retries++;
        } else {
          await this.removeFromQueue(request);
          await this.notifyClient('sync-failed', request);
        }
      }
    }

    await this.storeOfflineQueue();
    this.syncInProgress = false;
  }

  // Predictive caching using ML
  async predictiveCache() {
    const userPatterns = await this.getUserPatterns();
    const predictedResources = await this.predictResourceUsage(userPatterns);

    const cache = await caches.open(DYNAMIC_CACHE_NAME);

    for (const resource of predictedResources) {
      if (resource.confidence > 0.7) {
        try {
          const response = await fetch(resource.url);
          if (response.ok) {
            await cache.put(resource.url, response);
          }
        } catch (error) {
          console.warn('Predictive caching failed for:', resource.url);
        }
      }
    }
  }

  // Push notifications with ML-based timing
  async handlePushEvent(event) {
    const data = event.data.json();

    // ML-based notification optimization
    const optimalTiming = await this.calculateOptimalTiming(data);
    const personalization = await this.personalizeNotification(data);

    if (optimalTiming.shouldShow) {
      await self.registration.showNotification(personalization.title, {
        body: personalization.body,
        icon: '/icon-192.png',
        badge: '/badge-72.png',
        data: data,
        actions: personalization.actions,
        requireInteraction: data.priority === 'high',
        silent: optimalTiming.silentHours
      });
    } else {
      // Schedule for later
      await this.scheduleNotification(data, optimalTiming.suggestedTime);
    }
  }
  
  // Helper method to determine cache strategy based on URL
  getCacheStrategy(pathname) {
    return API_CACHE_STRATEGIES[pathname] || CACHE_STRATEGIES.CACHE_FIRST;
  }

  // Helper method to update cache
  async updateCache(request, response) {
    const cache = await caches.open(DYNAMIC_CACHE_NAME);
    await cache.put(request, response);
  }

  // Helper method for fallback response
  async fallbackResponse(request) {
    // Could return a custom offline page or a default response
    return new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'text/plain' }
    });
  }

  // Helper methods for offline queue management (stubs)
  async storeOfflineQueue() {
    // Implement storage using IndexedDB or localStorage
    console.log('Storing offline queue...');
  }

  async getOfflineQueue() {
    // Implement retrieval from storage
    console.log('Retrieving offline queue...');
    return this.offlineQueue;
  }

  async removeFromQueue(request) {
    // Implement removal from storage
    console.log('Removing request from queue:', request.url);
    this.offlineQueue = this.offlineQueue.filter(item => item.url !== request.url);
  }

  // Helper methods for ML and personalization (stubs)
  async getUserPatterns() {
    console.log('Getting user patterns...');
    // Fetch or infer user behavior patterns
    return [{ url: '/', confidence: 0.9 }, { url: '/settings', confidence: 0.8 }];
  }

  async predictResourceUsage(userPatterns) {
    console.log('Predicting resource usage...');
    // Use ML model to predict resources the user might need
    return [{ url: '/static/js/dashboard.js', confidence: 0.85 }];
  }

  async calculateOptimalTiming(notificationData) {
    console.log('Calculating optimal timing...');
    // ML model to determine best time to show notification
    return { shouldShow: true, suggestedTime: Date.now() + 3600000, silentHours: false };
  }

  personalizeNotification(notificationData) {
    console.log('Personalizing notification...');
    // Customize notification content based on user data
    return { 
      title: `Hey ${notificationData.userName || 'User'}!`, 
      body: notificationData.message || 'Check out your updated dashboard.',
      actions: [{ action: 'view', title: 'View' }]
    };
  }

  async scheduleNotification(data, time) {
    console.log('Scheduling notification for:', new Date(time));
    // Use a deferred notification API if available, or fallback
  }

  async notifyClient(type, data) {
    console.log(`Notifying client: ${type}`, data);
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({ type, data });
    });
  }
}

const advancedSW = new AdvancedServiceWorker();

self.addEventListener('install', event => {
  event.waitUntil(advancedSW.install());
});

self.addEventListener('activate', event => {
  event.waitUntil(advancedSW.activate());
});

self.addEventListener('fetch', event => {
  if (event.request.url.includes('/api/') && !navigator.onLine) {
    event.respondWith(advancedSW.handleOfflineRequest(event.request));
  } else {
    event.respondWith(advancedSW.handleFetch(event));
  }
});

self.addEventListener('sync', event => {
  if (event.tag === 'offline-sync') {
    event.waitUntil(advancedSW.handleBackgroundSync());
  }
});

self.addEventListener('push', event => {
  event.waitUntil(advancedSW.handlePushEvent(event));
});