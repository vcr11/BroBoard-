// frontend/src/api/api.js

import axios from 'axios';

// ✅ Create an Axios instance with base API URL
const API = axios.create({
  baseURL: window.location.hostname === 'localhost' 
    ? 'http://localhost:5050/api' 
    : `${window.location.protocol}//${window.location.hostname}:5050/api`,
});

// ✅ Attach JWT token from localStorage to all outgoing requests
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('broboard_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    // Handle error before request is sent
    return Promise.reject(error);
  }
);

export default API;