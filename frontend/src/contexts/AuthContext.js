
import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { setAuthToken, clearAuthToken, getAuthToken } from '../api/api';

console.log('AuthContext module loaded');

// Ensure React is properly loaded before creating context
if (typeof React === 'undefined' || !React.createContext) {
  console.error('React is not properly loaded in AuthContext');
  throw new Error('React is not available');
}

const AuthContext = createContext(null);

export const useAuth = () => {
  // Safety check for React hooks
  if (typeof React === 'undefined' || !React.useContext) {
    console.error('React.useContext is not available');
    return {
      user: null,
      token: null,
      login: async () => ({ success: false, message: 'React not loaded' }),
      logout: () => {},
      register: async () => ({ success: false, message: 'React not loaded' }),
      loading: false,
      isAuthenticated: false,
      clearAuthData: () => {}
    };
  }

  const context = useContext(AuthContext);
  if (!context) {
    console.error('useAuth must be used within an AuthProvider');
    // Return a safe fallback object instead of throwing
    return {
      user: null,
      token: null,
      login: async () => ({ success: false, message: 'Auth not initialized' }),
      logout: () => {},
      register: async () => ({ success: false, message: 'Auth not initialized' }),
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

  const clearAuthData = () => {
    setToken(null);
    setUser(null);
    clearAuthToken();
  };

  // Initialize auth state on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const currentToken = getAuthToken();
        console.log('🔍 Retrieved token from storage:', currentToken ? `${currentToken.length} chars` : 'null');
        
        if (currentToken && 
            currentToken !== 'null' && 
            currentToken !== 'undefined' && 
            currentToken.length > 20 &&
            currentToken.split('.').length === 3) { // Validate JWT format
          console.log('🔑 Restoring valid token from storage');
          setToken(currentToken);
          setAuthToken(currentToken);
          
          // Try to verify the token is still valid
          try {
            const response = await api.get('/auth/verify');
            if (response.data.user) {
              console.log('✅ Token verified, user data:', response.data.user);
              setUser(response.data.user);
            } else {
              console.log('🚫 Token verified but no user data received');
              // Try to get user profile separately
              try {
                const profileResponse = await api.get('/auth/me');
                if (profileResponse.data.user) {
                  setUser(profileResponse.data.user);
                } else {
                  clearAuthData();
                }
              } catch (profileError) {
                console.log('🚫 Profile fetch failed, clearing auth data');
                clearAuthData();
              }
            }
          } catch (error) {
            console.log('🚫 Token verification failed, clearing auth data');
            clearAuthData();
          }
        } else {
          console.log('🚫 No valid JWT token found in storage, clearing auth data');
          clearAuthData();
        }
      } catch (error) {
        console.error('🚫 Auth initialization error:', error);
        clearAuthData();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      clearAuthData();

      console.log('🔐 Attempting login for:', email);
      const response = await api.post('/auth/login', { email, password });
      console.log('✅ Login response received:', response.data);
      
      const { token: newToken, user: userData } = response.data;

      if (newToken && userData && newToken.split('.').length === 3) {
        console.log('🔑 Setting new token and user data');
        console.log('🔍 Token validation - Length:', newToken.length, 'Parts:', newToken.split('.').length);
        
        setToken(newToken);
        setUser(userData);
        setAuthToken(newToken);
        
        // Verify token was set correctly
        const storedToken = getAuthToken();
        console.log('✓ Token stored successfully:', !!storedToken);
        
        return { success: true, user: userData };
      } else {
        throw new Error('Invalid token format received from server');
      }
    } catch (error) {
      console.error('❌ Login failed:', error);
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
    isAuthenticated: !!user && !!token,
    clearAuthData
  };

  // Debug logging
  useEffect(() => {
    console.log('🔍 AuthContext state changed:', {
      hasUser: !!user,
      hasToken: !!token,
      isAuthenticated: !!user && !!token,
      loading,
      userName: user?.name || 'none',
      userEmail: user?.email || 'none'
    });
  }, [user, token, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
