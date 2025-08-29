import axios from 'axios';

// Determine the base URL based on environment
const getBaseURL = () => {
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:3000';
  }
  // For production/deployment, use relative URLs
  return '';
};

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    // COMPREHENSIVE DEBUG LOGGING
    console.log('🔍 API Request Debug:', {
      url: config.url,
      method: config.method?.toUpperCase(),
      hasToken: !!token,
      tokenPreview: token ? `${token.substring(0, 10)}...` : 'NO_TOKEN',
      fullToken: token, // Temporary for debugging
      localStorage: Object.keys(localStorage).reduce((acc, key) => {
        acc[key] = localStorage.getItem(key)?.substring(0, 20) + '...';
        return acc;
      }, {}),
      timestamp: new Date().toISOString()
    });

    // AGGRESSIVE DEMO TOKEN BLOCKING
    if (token === 'demo-token' || token === 'test-token' || 
        (token && (token.startsWith('demo-') || token.startsWith('test-')))) {
      console.error('🚨🚨🚨 CRITICAL: DEMO TOKEN DETECTED IN API INTERCEPTOR');
      console.error('🧹 EMERGENCY CLEARING ALL STORAGE AND CACHES');
      console.trace('Stack trace for demo token detection:');
      
      // Nuclear option - clear everything
      localStorage.clear();
      sessionStorage.clear();
      
      // Clear all cookies
      document.cookie.split(";").forEach(function(c) { 
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
      });
      
      // Clear browser caches
      if ('caches' in window) {
        caches.keys().then(names => {
          names.forEach(name => caches.delete(name));
        });
      }
      
      // Dispatch events
      window.dispatchEvent(new CustomEvent('tokenCleared'));
      window.dispatchEvent(new CustomEvent('authReset'));
      
      // Force redirect to login instead of reload to prevent loops
      setTimeout(() => {
        window.location.href = '/login';
      }, 100);
      
      return Promise.reject(new Error('🚨 DEMO TOKEN EMERGENCY BLOCK'));
    }

    // Block demo tokens at the source
    if (token && (token === 'test-token' || token.startsWith('demo-') || token.startsWith('test-'))) {
      console.error('🚨 DEMO TOKEN DETECTED IN API INTERCEPTOR:', token);
      console.error('🧹 Clearing demo token immediately');
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      window.dispatchEvent(new CustomEvent('tokenCleared'));
      return Promise.reject(new Error('Demo token blocked at request level'));
    }

    if (token) {
      console.log('🔐 Adding token to request:', config.url);
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.log('🔓 No token found for request:', config.url);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized responses or demo token errors
    if (error.response?.status === 401 || error.response?.status === 403) {
      const errorMessage = error.response?.data?.error || '';

      console.log('🚫 API Error Response:', {
        status: error.response?.status,
        error: errorMessage,
        url: error.config?.url
      });

      if (errorMessage.includes('demo token') || errorMessage.includes('Demo token') || 
          errorMessage.includes('Invalid token format')) {
        console.log('🚨 Demo token or malformed token detected, forcing full cleanup');
        localStorage.clear();
        sessionStorage.clear();
      } else {
        console.log('Authentication failed, clearing stored token');
        localStorage.removeItem('token');
      }

      // Dispatch a custom event to notify auth context
      window.dispatchEvent(new Event('tokenCleared'));
      window.dispatchEvent(new Event('authReset'));

      // Only redirect to login if we're not already on the login page
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Export the main api instance
export default api;

// Task API functions
export const taskAPI = {
  getAllTasks: () => api.get('/api/task'),
  getTaskById: (id) => api.get(`/api/task/${id}`),
  createTask: (taskData) => api.post('/api/task', taskData),
  updateTask: (id, taskData) => api.put(`/api/task/${id}`, taskData),
  deleteTask: (id) => api.delete(`/api/task/${id}`),
  completeTask: (id) => api.put(`/api/task/${id}/complete`),
  assignTask: (id, assigneeId) => api.put(`/api/task/${id}/assign`, { assigneeId })
};

// Auth API functions
export const authAPI = {
  login: (credentials) => api.post('/api/auth/login', credentials),
  register: (userData) => api.post('/api/auth/register', userData),
  logout: () => {
    localStorage.removeItem('token');
    return Promise.resolve();
  },
  getProfile: () => api.get('/api/auth/me'),
  verifyToken: () => api.get('/api/auth/verify')
};

// Expense API functions
export const expenseAPI = {
  getAllExpenses: () => api.get('/api/expense'),
  createExpense: (expenseData) => api.post('/api/expense', expenseData),
  updateExpense: (id, expenseData) => api.put(`/api/expense/${id}`, expenseData),
  deleteExpense: (id) => api.delete(`/api/expense/${id}`)
};

// Group API functions
export const groupAPI = {
  getMembers: () => api.get('/api/group/members'),
  inviteMember: (email) => api.post('/api/group/invite', { email }),
  removeMember: (userId) => api.delete(`/api/group/member/${userId}`)
};

// Availability API functions
export const availabilityAPI = {
  get: () => api.get('/api/availability'),
  submit: (data) => api.post('/api/availability', data),
  update: (data) => api.put('/api/availability', data)
};

// Recurring Task API functions
export const recurringTaskAPI = {
  getRecurringTasks: () => api.get('/api/recurring-tasks'),
  createRecurringTask: (taskData) => api.post('/api/recurring-tasks', taskData),
  updateRecurringTask: (id, taskData) => api.put(`/api/recurring-tasks/${id}`, taskData),
  deleteRecurringTask: (id) => api.delete(`/api/recurring-tasks/${id}`),
  toggleRecurringTask: (id) => api.patch(`/api/recurring-tasks/${id}/toggle`),
  generateTasks: (id, data) => api.post(`/api/recurring-tasks/${id}/generate`, data)
};