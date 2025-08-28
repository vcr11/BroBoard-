
import axios from 'axios';

// Create API instance with proper configuration for Replit
const getBaseURL = () => {
  if (process.env.NODE_ENV === 'production') {
    return '/api';
  }
  
  // In development, use the current hostname with backend port (3000)
  const hostname = window.location.hostname;
  return `https://${hostname.replace(':3001', '')}:3000/api`;
};

const API = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.log('API Request:', config.method?.toUpperCase(), config.url, config.data);
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
API.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.data);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data || error.message);

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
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
