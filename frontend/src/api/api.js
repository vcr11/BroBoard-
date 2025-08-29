import axios from 'axios';

const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? '/api'
  : 'http://localhost:3000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management with proper storage
let authToken = null;

export const setAuthToken = (token) => {
  if (token && token !== 'demo-token' && token.length > 10) {
    authToken = token;
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    authToken = null;
    delete api.defaults.headers.common['Authorization'];
  }
};

export const getAuthToken = () => authToken;

export const clearAuthToken = () => {
  authToken = null;
  delete api.defaults.headers.common['Authorization'];
};

// Request interceptor to ensure proper token handling
api.interceptors.request.use(
  (config) => {
    // Only add auth header if we have a valid token
    if (authToken && authToken !== 'demo-token' && authToken.length > 10) {
      config.headers.Authorization = `Bearer ${authToken}`;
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
      // Clear invalid token and redirect to login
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