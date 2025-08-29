import axios from 'axios';

// Get base URL from environment or use relative path for production
const getBaseURL = () => {
  // In development, use localhost:3000 if available, otherwise use relative path
  if (process.env.NODE_ENV === 'development') {
    return process.env.REACT_APP_API_URL || 'http://localhost:3000';
  }
  // In production, use relative path (same origin)
  return '';
};

// Create axios instance with dynamic base URL - NO INTERCEPTORS
const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  }
});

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