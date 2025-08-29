import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/api';

// Create context with proper default structure
const AuthContext = createContext({
  user: null,
  token: null,
  login: () => Promise.resolve({ success: false }),
  logout: () => {},
  register: () => Promise.resolve({ success: false }),
  loading: false,
  isAuthenticated: false,
  clearAuthData: () => {}
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  // Always return the context - it will have defaults from createContext
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false); // Start with false to prevent loops
  const [token, setToken] = useState(null);

  // Function to clear all authentication data
  const clearAuthData = () => {
    setToken(null);
    setUser(null);
  };

  // Simplified auth check - no storage manipulation
  useEffect(() => {
    // Just set loading to false immediately - no persistent auth
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      const response = await api.post('/api/auth/login', { email, password });
      const { token: newToken, user: userData } = response.data;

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
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearAuthData();
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      const response = await api.post('/api/auth/register', userData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Registration failed:', error);
      return { 
        success: false, 
        message: error.response?.data?.error || 'Registration failed' 
      };
    } finally {
      setLoading(false);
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