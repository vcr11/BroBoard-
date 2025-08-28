import axios from 'axios';

// Base API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || (
  window.location.hostname === 'localhost' 
    ? 'http://localhost:5000/api' 
    : `${window.location.protocol}//${window.location.hostname}:5000/api`
);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url, config.data);
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.data);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data);

    // Handle authentication errors
    if (error.response?.status === 401) {
      const errorMessage = error.response?.data?.message;
      if (errorMessage === 'Token expired' || errorMessage === 'Invalid token' || errorMessage === 'Authentication failed') {
        console.log('Authentication failed, clearing session...');
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        // Only redirect if not already on login page
        if (window.location.pathname !== '/' && window.location.pathname !== '/login') {
          window.location.href = '/';
        }
      }
    }

    return Promise.reject(error);
  }
);

// Add connection status check
export const checkConnection = async () => {
  try {
    const response = await api.get('/health');
    return { connected: true, data: response.data };
  } catch (error) {
    console.error('Connection check failed:', error);
    return { connected: false, error: error.message };
  }
};

// Group API functions
const groupAPI = {
  join: (groupCode) => api.post('/group/join', { groupCode }),
  getMembers: () => api.get('/group/users'),
};

// Task API functions
const taskAPI = {
  create: (taskData) => api.post('/tasks', taskData),
  getAll: () => api.get('/tasks'),
  getAllTasks: () => api.get('/tasks'), // Alias for consistency
  getMyTasks: () => api.get('/tasks/my'),
  update: (id, taskData) => api.put(`/tasks/${id}`, taskData),
  delete: (id) => api.delete(`/tasks/${id}`),
  // Get user's tasks
  getUserTasks: () => api.get('/tasks/my'),

  // Update task status
  updateTaskStatus: (taskId, status) => api.patch(`/tasks/${taskId}/status`, { status }),

  // Assign existing tasks
  assignExistingTasks: () => api.post('/assign-tasks/existing'),

  // Enhanced Task API with analytics
  getTaskAnalytics: (timeRange) => api.get(`/tasks/analytics/${timeRange}`)
};

// Availability API functions
const availabilityAPI = {
  submit: (availabilityData) => api.post('/availability', availabilityData),
  get: () => api.get('/availability'),
};

const expenseAPI = {
  createExpense: (expenseData) =>
    api.post('/expenses', expenseData),
  getGroupExpenses: () => api.get('/expenses'),
  getGroupBalances: () => api.get('/expenses/balances'),
  updateExpense: (id, data) => api.put(`/expenses/${id}`, data),
  deleteExpense: (id) => api.delete(`/expenses/${id}`),
  getAnalytics: (timeRange) => api.get(`/expenses/analytics/${timeRange}`),
  recordSettlement: (settlement) => api.post('/expenses/settlements', settlement),
  // AI-powered endpoints
  categorizeExpense: (description, amount) => api.post('/expenses/categorize', { description, amount }),
  analyzeSpending: (timeRange) => api.get(`/expenses/analysis/${timeRange}`),
  processReceipt: (receiptText) => api.post('/expenses/process-receipt', { receiptText })
};

// Analytics API
const analyticsAPI = {
  getFairnessMetrics: () => api.get('/analytics/fairness'),
  getMediationSuggestions: (conflictType) => api.post('/analytics/mediation', { conflictType }),
  getPerformanceAnalytics: (timeRange) => api.get(`/analytics/performance/${timeRange}`),
  getGroupAnalytics: (timeRange = 'week') => api.get(`/analytics?range=${timeRange}`),
  getUserStats: () => api.get('/analytics/user'),
  getTaskInsights: () => api.get('/analytics/tasks')
};

// Notification API
const notificationAPI = {
  getNotifications: () => api.get('/notification'),
  getUnreadCount: () => api.get('/notification/unread-count'),
  markAsRead: (id) => api.patch(`/notification/${id}/read`),
  markAllAsRead: () => api.patch('/notification/read-all')
};

// Recurring Task API
const recurringTaskAPI = {
  getRecurringTasks: () => api.get('/recurring-tasks'),
  createRecurringTask: (data) => api.post('/recurring-tasks', data),
  toggleRecurringTask: (id) => api.patch(`/recurring-tasks/${id}/toggle`),
  generateTasks: (id, data) => api.post(`/recurring-tasks/${id}/generate`, data)
};


// Announcement API functions
const announcementAPI = {
  create: (announcementData) => api.post('/announcements', announcementData),
  getAll: () => api.get('/announcements'),
  delete: (id) => api.delete(`/announcements/${id}`)
};

// Auth API functions
const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return Promise.resolve();
  },
  verifyToken: () => api.get('/auth/verify'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.post('/auth/verify-email', { token })
};

// Export all APIs
export {
  authAPI,
  taskAPI,
  expenseAPI,
  availabilityAPI,
  groupAPI,
  analyticsAPI,
  notificationAPI,
  recurringTaskAPI,
  announcementAPI
};

export default api;