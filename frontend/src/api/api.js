import axios from 'axios';

// Always use relative URL for API calls since backend serves frontend
const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Log the request
    console.log('API Request:', config.method?.toUpperCase(), config.url, config.data || null);

    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.data);
    return response;
  },
  async (error) => {
    console.error('API Response Error:', error.response?.status, error.response?.data);

    if (error.response?.status === 401) {
      const originalRequest = error.config;

      // Don't retry if this is already a retry or if it's a login request
      if (originalRequest._retry || originalRequest.url?.includes('/auth/login')) {
        console.log('Authentication failed, clearing session...');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(error);
      }

      // Try to refresh token
      try {
        const user = localStorage.getItem('user');
        if (user) {
          const userData = JSON.parse(user);
          const refreshResponse = await fetch('/api/auth/refresh', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userId: userData.id })
          });

          if (refreshResponse.ok) {
            const refreshData = await refreshResponse.json();
            if (refreshData.success && refreshData.token) {
              localStorage.setItem('token', refreshData.token);
              originalRequest.headers.Authorization = `Bearer ${refreshData.token}`;
              originalRequest._retry = true;
              return api(originalRequest);
            }
          }
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
      }

      console.log('Authentication failed, clearing session...');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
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
  // Get group expenses
  getGroupExpenses: async () => {
    console.log('API Request:', 'GET', '/expenses', null);
    const response = await fetch('/api/expenses', {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    const data = await response.json();
    console.log('API Response:', response.status, data);
    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch expenses');
    }
    return data;
  },

  // Get group balances
  getGroupBalances: async () => {
    console.log('API Request:', 'GET', '/expenses/balances', null);
    const response = await fetch('/api/expenses/balances', {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    const data = await response.json();
    console.log('API Response:', response.status, data);
    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch balances');
    }
    return data;
  },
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

// User API functions
const userAPI = {
  getMe: () => api.get('/auth/me'),
  updateProfile: (userData) => api.put('/auth/profile', userData),
  getProfile: () => api.get('/auth/profile')
};

// Export all APIs
export {
  authAPI,
  userAPI,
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