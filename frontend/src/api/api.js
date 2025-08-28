import axios from 'axios';

// Create axios instance with base configuration
const API = axios.create({
  baseURL: 'http://localhost:3000/api', // Direct connection to backend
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
      localStorage.removeItem('token');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

// Auth API functions
export const authAPI = {
  login: (credentials) => API.post('/auth/login', credentials),
  register: (userData) => API.post('/auth/register', userData),
  getMe: () => API.get('/auth/me'),
  verifyEmail: (data) => API.post('/auth/verify-email', data),
  resendOTP: (data) => API.post('/auth/resend-otp', data),
  forgotPassword: (data) => API.post('/auth/forgot-password', data),
  resetPassword: (data) => API.post('/auth/reset-password', data),
};

// Group API functions
export const groupAPI = {
  join: (groupCode) => API.post('/group/join', { groupCode }),
  getMembers: () => API.get('/group/users'),
};

// Task API functions
export const taskAPI = {
  create: (taskData) => API.post('/tasks', taskData),
  getAll: () => API.get('/tasks'),
  getMy: () => API.get('/tasks/my'),
  update: (id, taskData) => API.put(`/tasks/${id}`, taskData),
  delete: (id) => API.delete(`/tasks/${id}`),
};

// Availability API functions
export const availabilityAPI = {
  submit: (availabilityData) => API.post('/availability', availabilityData),
  get: () => API.get('/availability'),
};

export default API;