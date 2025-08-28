import axios from 'axios';

// Create axios instance with base configuration
const API = axios.create({
  baseURL: '/api', // Use relative path for same-port deployment
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
API.interceptors.request.use(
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
API.interceptors.response.use(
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

// Group API functions
const groupAPI = {
  join: (groupCode) => API.post('/group/join', { groupCode }),
  getMembers: () => API.get('/group/users'),
};

// Task API functions
const taskAPI = {
  create: (taskData) => API.post('/tasks', taskData),
  getAll: () => API.get('/tasks'),
  getAllTasks: () => API.get('/tasks'), // Alias for consistency
  getMyTasks: () => API.get('/tasks/my'),
  update: (id, taskData) => API.put(`/tasks/${id}`, taskData),
  delete: (id) => API.delete(`/tasks/${id}`),
  // Get user's tasks
  getUserTasks: () => API.get('/tasks/my'),

  // Update task status
  updateTaskStatus: (taskId, status) => API.patch(`/tasks/${taskId}/status`, { status }),

  // Assign existing tasks
  assignExistingTasks: () => API.post('/assign-tasks/existing'),

  // Enhanced Task API with analytics
  getTaskAnalytics: (timeRange) => API.get(`/tasks/analytics/${timeRange}`)
};

// Availability API functions
const availabilityAPI = {
  submit: (availabilityData) => API.post('/availability', availabilityData),
  get: () => API.get('/availability'),
};

const expenseAPI = {
  createExpense: (expenseData) =>
    API.post('/expenses', expenseData),
  getGroupExpenses: () => API.get('/expenses'),
  getGroupBalances: () => API.get('/expenses/balances'),
  updateExpense: (id, data) => API.put(`/expenses/${id}`, data),
  deleteExpense: (id) => API.delete(`/expenses/${id}`),
  getAnalytics: (timeRange) => API.get(`/expenses/analytics/${timeRange}`),
  recordSettlement: (settlement) => API.post('/expenses/settlements', settlement),
  // AI-powered endpoints
  categorizeExpense: (description, amount) => API.post('/expenses/categorize', { description, amount }),
  analyzeSpending: (timeRange) => API.get(`/expenses/analysis/${timeRange}`),
  processReceipt: (receiptText) => API.post('/expenses/process-receipt', { receiptText })
};

// Analytics API
const analyticsAPI = {
  getFairnessMetrics: () => API.get('/analytics/fairness'),
  getMediationSuggestions: (conflictType) => API.post('/analytics/mediation', { conflictType }),
  getPerformanceAnalytics: (timeRange) => API.get(`/analytics/performance/${timeRange}`),
  getGroupAnalytics: (timeRange = 'week') => API.get(`/analytics?range=${timeRange}`),
  getUserStats: () => API.get('/analytics/user'),
  getTaskInsights: () => API.get('/analytics/tasks')
};

// Notification API
const notificationAPI = {
  getNotifications: () => API.get('/notification'),
  getUnreadCount: () => API.get('/notification/unread-count'),
  markAsRead: (id) => API.patch(`/notification/${id}/read`),
  markAllAsRead: () => API.patch('/notification/read-all')
};

// Recurring Task API
const recurringTaskAPI = {
  getRecurringTasks: () => API.get('/recurring-tasks'),
  createRecurringTask: (data) => API.post('/recurring-tasks', data),
  toggleRecurringTask: (id) => API.patch(`/recurring-tasks/${id}/toggle`),
  generateTasks: (id, data) => API.post(`/recurring-tasks/${id}/generate`, data)
};


// Auth API functions
const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
  getProfile: () => API.get('/auth/me'),
  refresh: (data) => API.post('/auth/refresh', data),
};

// Export all APIs
export {
  authAPI,
  taskAPI,
  availabilityAPI,
  groupAPI,
  expenseAPI,
  analyticsAPI,
  notificationAPI,
  recurringTaskAPI,
  messageAPI: {
    send: (messageData) => API.post('/messages', messageData),
    getByGroup: () => API.get('/messages/group'),
    getByRelated: (relatedType, relatedId) => API.get(`/messages/${relatedType}/${relatedId}`),
    markAsRead: (messageId) => API.put(`/messages/${messageId}/read`)
  },
  announcementAPI: {
    create: (announcementData) => API.post('/announcements', announcementData),
    getAll: () => API.get('/announcements'),
    delete: (id) => API.delete(`/announcements/${id}`)
  }
};

export default API;