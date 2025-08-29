import axios from 'axios';

// Base API URL - adjust based on your backend port
const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token && token !== 'null' && token !== 'undefined') {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

const TOKEN_KEY = 'token';

// Token management
export const setAuthToken = (token) => {
  if (token && typeof token === 'string' && token.split('.').length === 3) {
    localStorage.setItem(TOKEN_KEY, token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    console.log('🔑 Valid JWT token set in localStorage and axios headers');
  } else {
    console.log('❌ Invalid token format, clearing auth data');
    clearAuthToken();
  }
};

export const getAuthToken = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  console.log('🔍 Getting token from localStorage:', token ? `${token.length} chars` : 'null');

  // Validate token format before returning
  if (token && token !== 'null' && token !== 'undefined' && token.split('.').length === 3) {
    return token;
  }

  console.log('❌ Invalid token found in localStorage, clearing it');
  localStorage.removeItem(TOKEN_KEY);
  return null;
};

export const clearAuthToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to clear token:', error);
  }
  delete api.defaults.headers.common['Authorization'];
};

// Initialize token on load
const initToken = getAuthToken();
if (initToken) {
  api.defaults.headers.common['Authorization'] = `Bearer ${initToken}`;
}

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const currentToken = getAuthToken();
    if (currentToken) {
      config.headers.Authorization = `Bearer ${currentToken}`;
      console.log('🔐 API Request with token:', currentToken.substring(0, 20) + '...');
    } else {
      console.log('⚠️ API Request without token');
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      clearAuthToken();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// Task API functions
export const taskAPI = {
  createTask: (taskData) => api.post('/tasks', taskData),
  getAllTasks: () => api.get('/tasks'),
  getMyTasks: () => api.get('/tasks/my'),
  getCreatedTasks: () => api.get('/tasks/created'),
  assignExistingTasks: () => api.post('/assign-tasks/existing'),
  updateTaskStatus: (taskId, status) => api.patch(`/tasks/${taskId}/status`, { status }),
  getTaskAnalytics: (timeRange) => api.get(`/analytics/tasks?timeRange=${timeRange}`),
  getTask: (taskId) => api.get(`/tasks/${taskId}`),
  updateTask: (taskId, taskData) => api.put(`/tasks/${taskId}`, taskData),
  deleteTask: (taskId) => api.delete(`/tasks/${taskId}`)
};

// Auth API functions
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => {
    clearAuthToken();
    return Promise.resolve();
  },
  getProfile: () => api.get('/auth/me'),
  verifyToken: () => api.get('/auth/verify')
};

// Expense API functions
export const expenseAPI = {
  getAllExpenses: () => api.get('/expense'),
  createExpense: (expenseData) => api.post('/expense', expenseData),
  updateExpense: (id, expenseData) => api.put(`/expense/${id}`, expenseData),
  deleteExpense: (id) => api.delete(`/expense/${id}`),
  getAnalytics: (timeRange) => api.get(`/analytics/expenses?timeRange=${timeRange}`)
};

// Group API functions
export const groupAPI = {
  getMembers: () => api.get('/group/members'),
  inviteMember: (email) => api.post('/group/invite', { email }),
  removeMember: (userId) => api.delete(`/group/member/${userId}`)
};

// Availability API functions
export const availabilityAPI = {
  get: () => api.get('/availability'),
  submit: (data) => api.post('/availability', data),
  update: (data) => api.put('/availability', data)
};

// Recurring Task API functions
export const recurringTaskAPI = {
  getRecurringTasks: () => api.get('/recurring-tasks'),
  createRecurringTask: (taskData) => api.post('/recurring-tasks', taskData),
  updateRecurringTask: (id, taskData) => api.put(`/recurring-tasks/${id}`, taskData),
  deleteRecurringTask: (id) => api.delete(`/recurring-tasks/${id}`),
  toggleRecurringTask: (id) => api.patch(`/recurring-tasks/${id}/toggle`),
  generateTasks: (id, data) => api.post(`/recurring-tasks/${id}/generate`, data)
};

// Analytics API functions
export const analyticsAPI = {
  getExpenseAnalytics: (timeRange) => api.get(`/analytics/expenses?timeRange=${timeRange}`),
  getTaskAnalytics: (timeRange) => api.get(`/analytics/tasks?timeRange=${timeRange}`),
  getProductivityMetrics: () => api.get('/analytics/productivity')
};

// AI Analytics API functions
export const aiAnalyticsAPI = {
  getComprehensiveAnalytics: (timeRange) => api.get(`/ai-analytics/comprehensive/${timeRange}`),
  getTaskPredictions: (userId) => api.get(`/ai-analytics/predict/tasks/${userId}`),
  getHarmonyScore: () => api.get('/ai-analytics/harmony-score')
};