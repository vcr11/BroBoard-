
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/api';

// Create context with default value
const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  const checkAuthStatus = async () => {
    try {
      const savedToken = localStorage.getItem('token');
      if (!savedToken || savedToken === 'null' || savedToken === 'undefined' || savedToken.trim() === '') {
        setLoading(false);
        return;
      }

      // Basic token validation - JWT should have 3 parts
      const tokenParts = savedToken.split('.');
      if (tokenParts.length !== 3) {
        console.warn('Invalid JWT token format, removing from storage');
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setLoading(false);
        return;
      }

      // Additional validation - check if token parts are base64
      try {
        JSON.parse(atob(tokenParts[1])); // Decode payload
      } catch (decodeError) {
        console.warn('Invalid JWT token payload, removing from storage');
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setLoading(false);
        return;
      }

      setToken(savedToken);

      const response = await api.get('/api/auth/me');
      if (response.data && response.data.user) {
        setUser(response.data.user);
      } else {
        throw new Error('Invalid user data received');
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { token: newToken, user: userData } = response.data;

      // Validate token format before storing
      if (newToken && newToken.split('.').length === 3) {
        localStorage.setItem('token', newToken);
        setToken(newToken);
        setUser(userData);
        return { success: true, user: userData };
      } else {
        throw new Error('Invalid token received from server');
      }
    } catch (error) {
      console.error('Login failed:', error);
      // Clear any invalid tokens
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const register = async (userData) => {
    try {
      const response = await api.post('/api/auth/register', userData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Registration failed:', error);
      return { 
        success: false, 
        message: error.response?.data?.error || 'Registration failed' 
      };
    }
  };

  const value = {
    user,
    token,
    login,
    logout,
    register,
    loading,
    isAuthenticated: !!user && !!token
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
