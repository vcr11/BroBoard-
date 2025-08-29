
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/api';

// Create context with a default value that won't cause null errors
const AuthContext = createContext({
  user: null,
  token: null,
  login: () => Promise.resolve({ success: false }),
  logout: () => {},
  register: () => Promise.resolve({ success: false }),
  loading: true,
  isAuthenticated: false
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    console.error('useAuth must be used within an AuthProvider');
    // Return default values instead of throwing to prevent app crash
    return {
      user: null,
      token: null,
      login: () => Promise.resolve({ success: false }),
      logout: () => {},
      register: () => Promise.resolve({ success: false }),
      loading: false,
      isAuthenticated: false
    };
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    // Clean up any corrupted tokens on app start
    try {
      const token = localStorage.getItem('token');
      if (token && (token === 'null' || token === 'undefined' || token.split('.').length !== 3)) {
        console.log('Cleaning up corrupted token');
        localStorage.removeItem('token');
      }
    } catch (error) {
      console.error('Error during token cleanup:', error);
      localStorage.removeItem('token');
    }
    
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const savedToken = localStorage.getItem('token');
      if (!savedToken || savedToken === 'null' || savedToken === 'undefined') {
        setLoading(false);
        return;
      }

      // Basic token validation - check if it looks like a JWT
      const tokenParts = savedToken.split('.');
      if (tokenParts.length !== 3) {
        console.log('Malformed token detected, clearing...');
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setLoading(false);
        return;
      }

      // Set token first to enable authenticated requests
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

  const login = async (email, password) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { token: newToken, user: userData } = response.data;

      localStorage.setItem('token', newToken);
      setToken(newToken);
      setUser(userData);

      return { success: true, user: userData };
    } catch (error) {
      console.error('Login failed:', error);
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
