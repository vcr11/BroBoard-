
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/api';
import { validateToken, cleanupInvalidTokens } from '../utils/authUtils';

// Create context with a proper default value structure
const AuthContext = createContext({
  user: null,
  token: null,
  login: () => {},
  logout: () => {},
  register: () => {},
  loading: true,
  isAuthenticated: false,
  clearAuthData: () => {}
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    console.warn('⚠️ AuthContext is null. Are you outside <AuthProvider>?');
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
      
      // First, cleanup any invalid tokens
      const cleanupPerformed = cleanupInvalidTokens();
      if (cleanupPerformed) {
        console.log('Invalid token was cleaned up');
      }
      
      const savedToken = localStorage.getItem('token');
      console.log('🔍 AuthContext Debug:', {
        hasToken: !!savedToken,
        tokenPreview: savedToken ? `${savedToken.substring(0, 10)}...` : 'NO_TOKEN',
        allLocalStorage: Object.keys(localStorage).reduce((acc, key) => {
          acc[key] = localStorage.getItem(key);
          return acc;
        }, {}),
        timestamp: new Date().toISOString()
      });
      
      // Check for demo tokens and remove them immediately
      if (savedToken === 'demo-token' || savedToken === 'test-token' || 
          (savedToken && (savedToken.startsWith('demo-') || savedToken.startsWith('test-')))) {
        console.error('🚨 DEMO TOKEN DETECTED IN AUTH CONTEXT:', savedToken);
        console.log('🧹 Demo/test token detected, clearing and redirecting...');
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        clearAuthData();
        setLoading(false);
        // Force redirect to login if we're on a protected route
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login';
        }
        return;
      }
      
      if (!savedToken || !validateToken(savedToken)) {
        console.log('No valid token found, staying logged out');
        clearAuthData();
        setLoading(false);
        return;
      }

      setToken(savedToken);

      const response = await api.get('/api/auth/me');
      if (response.data && response.data.user) {
        setUser(response.data.user);
        console.log('✅ User authenticated successfully:', response.data.user.email);
      } else {
        throw new Error('Invalid user data received');
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      
      // Handle specific demo token rejections
      if (error.response?.status === 403 && 
          (error.response?.data?.error?.includes('demo token') || 
           error.response?.data?.error?.includes('Demo token'))) {
        console.error('🚨 Backend rejected demo token, forcing cleanup');
        localStorage.clear();
        sessionStorage.clear();
        clearAuthData();
        window.location.href = '/login';
        return;
      }
      
      // If the API call fails with auth errors, clear everything
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('Authentication failed, clearing stored data');
        clearAuthData();
        // Redirect to login if we're on a protected route
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login';
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuthStatus();
    
    // Listen for token cleanup events from the API interceptor
    const handleTokenCleared = () => {
      console.log('Token cleared event received, updating auth state');
      clearAuthData();
    };
    
    // Listen for force auth reset events
    const handleAuthReset = () => {
      console.log('Auth reset event received, clearing auth state');
      clearAuthData();
    };
    
    window.addEventListener('tokenCleared', handleTokenCleared);
    window.addEventListener('authReset', handleAuthReset);
    
    return () => {
      window.removeEventListener('tokenCleared', handleTokenCleared);
      window.removeEventListener('authReset', handleAuthReset);
    };
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { token: newToken, user: userData } = response.data;

      // Validate token format before storing
      if (newToken && validateToken(newToken)) {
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
