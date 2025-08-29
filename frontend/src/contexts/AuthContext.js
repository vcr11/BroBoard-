
import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { setAuthToken, clearAuthToken, getAuthToken } from '../api/api';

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
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(null);

  // Function to clear all authentication data
  const clearAuthData = () => {
    setToken(null);
    setUser(null);
    clearAuthToken();
  };

  // Initialize auth state
  useEffect(() => {
    const currentToken = getAuthToken();
    if (currentToken && currentToken !== 'demo-token' && currentToken.length > 10) {
      setToken(currentToken);
      // Optionally verify token with backend here
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      clearAuthData(); // Clear any existing auth data first

      const response = await api.post('/auth/login', { email, password });
      const { token: newToken, user: userData } = response.data;

      if (newToken && userData && newToken !== 'demo-token' && newToken.length > 10) {
        setToken(newToken);
        setUser(userData);
        setAuthToken(newToken); // Set token in API client
        return { success: true, user: userData };
      } else {
        throw new Error('Invalid token received from server');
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
      const response = await api.post('/auth/register', userData);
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
    isAuthenticated: !!user && !!token && token !== 'demo-token',
    clearAuthData
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
