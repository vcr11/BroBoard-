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
    // NUCLEAR OPTION: Check ALL possible token sources
    const tokens = [
      localStorage.getItem('token'),
      sessionStorage.getItem('token'),
      localStorage.getItem('authToken'),
      sessionStorage.getItem('authToken')
    ].filter(Boolean);
    
    // Check for any demo tokens in any source
    const hasDemoToken = tokens.some(token => 
      token === 'demo-token' || 
      token === 'test-token' || 
      token.startsWith('demo-') || 
      token.startsWith('test-') ||
      token.includes('demo') ||
      token.includes('test') ||
      token.length < 10
    );
    
    if (hasDemoToken) {
      console.error('🚫 NUCLEAR CLEANUP: Demo token detected, clearing EVERYTHING');
      localStorage.clear();
      sessionStorage.clear();
      
      // Clear all cookies too
      document.cookie.split(";").forEach(function(c) { 
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
      });
      
      window.dispatchEvent(new CustomEvent('tokenCleared'));
      window.dispatchEvent(new CustomEvent('authReset'));
      
      // Force page reload to clear any cached tokens
      window.location.reload();
      return config;
    }
    
    const token = localStorage.getItem('token');
    
    if (token && token !== 'null' && token !== 'undefined' && token.trim() !== '') {
      // Ensure token is properly formatted (3 parts separated by dots for JWT)
      const tokenParts = token.split('.');
      if (tokenParts.length === 3) {
        // Additional validation - check if each part is valid base64
        try {
          atob(tokenParts[0]);
          atob(tokenParts[1]);
          // Third part is signature, don't need to decode
          config.headers.Authorization = `Bearer ${token}`;
          console.log('Adding valid token to request:', config.url);
        } catch (error) {
          console.warn('Token contains invalid base64, removing from storage:', error.message);
          localStorage.removeItem('token');
          window.dispatchEvent(new CustomEvent('tokenCleared'));
        }
      } else {
        console.warn('Invalid token format detected, removing from storage. Token parts:', tokenParts.length, 'Token preview:', token.substring(0, 20) + '...');
        localStorage.removeItem('token');
        // Also clear from the context
        window.dispatchEvent(new CustomEvent('tokenCleared'));
      }
    } else {
      console.log('No token available for request:', config.url);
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

      if (errorMessage.includes('demo token') || errorMessage.includes('Invalid token format')) {
        console.log('Demo token or malformed token detected, clearing auth data');
      } else {
        console.log('Authentication failed, clearing stored token');
      }

      localStorage.removeItem('token');

      // Dispatch a custom event to notify auth context
      window.dispatchEvent(new Event('tokenCleared'));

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