import axios from 'axios';
import config from '../config/config.js';

const API_BASE_URL = config.API_BASE_URL || (process.env.NODE_ENV === 'production' ? '/api' : 'http://0.0.0.0:5000/api');
const TOKEN_KEY = 'token';

// --- Token helpers FIRST (no hoisting issues) ---
export const getAuthToken = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && token !== 'null' && token !== 'undefined' && token.split('.').length === 3) {
    return token;
  }
  localStorage.removeItem(TOKEN_KEY);
  return null;
};

export const clearAuthToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {}
};

export const setAuthToken = (token) => {
  if (token && typeof token === 'string' && token.split('.').length === 3) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    clearAuthToken();
  }
};

// --- axios instance ---
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

// --- ONE request interceptor (not two) ---
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// --- response interceptor ---
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      clearAuthToken();
      if (window.location.pathname !== '/login') window.location.href = '/login';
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
  getAllExpenses: () => api.get('/expenses'),
  createExpense: (expenseData) => api.post('/expenses', expenseData),
  updateExpense: (id, expenseData) => api.put(`/expenses/${id}`, expenseData),
  deleteExpense: (id) => api.delete(`/expenses/${id}`),
  getAnalytics: (timeRange) => api.get(`/analytics/expenses?timeRange=${timeRange}`),
  getBalances: () => api.get('/expenses/balances'),
  getExpenseAnalytics: (timeRange) => api.get(`/expenses/analytics/${timeRange}`),
  getSpendingAnalysis: (timeRange) => api.get(`/expenses/analysis/${timeRange}`),
  categorizeExpense: (data) => api.post('/expenses/categorize', data),
  processReceipt: (receiptData) => api.post('/expenses/process-receipt', receiptData),
  getBudgets: () => api.get('/expenses/budgets'),
  createBudget: (budgetData) => api.post('/expenses/budgets', budgetData),
  getSpending: (timeRange) => api.get(`/expenses/spending/${timeRange}`)
};

// Group API functions
export const groupAPI = {
  getMembers: () => api.get('/group/users'),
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


// Add missing expense API methods
expenseAPI.categorizeExpense = async (data) => {
  const response = await api.post('/expenses/categorize', data);
  return response;
};

// Ensure all required methods are properly defined
expenseAPI.getGroupExpenses = async () => {
  const response = await api.get('/expenses');
  return response;
};

expenseAPI.getGroupBalances = async () => {
  const response = await api.get('/expenses/balances');
  return response;
};

expenseAPI.createExpense = async (data) => {
  const response = await api.post('/expenses', data);
  return response;
};

expenseAPI.updateExpense = async (id, data) => {
  const response = await api.put(`/expenses/${id}`, data);
  return response;
};

expenseAPI.deleteExpense = async (id) => {
  const response = await api.delete(`/expenses/${id}`);
  return response;
};