
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/api';

// Create context with null as default - will be properly initialized by provider
const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    console.warn('⚠️ useAuth must be used within an AuthProvider');
    // Return safe defaults to prevent crashes
    return {
      user: null,
      token: null,
      login: () => Promise.resolve({ success: false, message: 'Auth not available' }),
      logout: () => {},
      register: () => Promise.resolve({ success: false, message: 'Auth not available' }),
      loading: false,
      isAuthenticated: false,
      clearAuthData: () => {}
    };
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  // Function to clear all authentication data
  const clearAuthData = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const checkAuthStatus = async () => {
    try {
      console.log('🔍 AuthContext checkAuthStatus - START');
      
      const token = localStorage.getItem('token');
      
      // Only clear if we find problematic tokens
      if (token === 'demo-token' || token === 'test-token' || 
          (token && (token.startsWith('demo-') || token.startsWith('test-')))) {
        console.log('🚨 Demo token found, clearing once');
        localStorage.clear();
        sessionStorage.clear();
        clearAuthData();
      } else if (!token) {
        console.log('No token found, user needs to login');
        clearAuthData();
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Auth check failed:', error);
      clearAuthData();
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

      // NO TOKEN STORAGE - only in memory for this session
      if (newToken && userData) {
        setToken(newToken);
        setUser(userData);
        return { success: true, user: userData };
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      console.error('Login failed:', error);
      clearAuthData();
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const logout = () => {
    clearAuthData();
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
    isAuthenticated: !!user && !!token,
    clearAuthData
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
