import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateTask from './pages/CreateTask';
import Availability from './pages/Availability';
import GroupMembers from './pages/GroupMembers';
import JoinGroup from './pages/JoinGroup';
import ForgotPassword from './pages/ForgotPassword';
import VerifyEmail from './pages/VerifyEmail';
import Navbar from './components/Navbar';
import AllTasks from './pages/AllTasks'; // Import the new AllTasks page
import Expenses from './pages/Expenses'; // Import the new Expenses page
import Settlement from './pages/Settlement'; // Import the Settlement page
import Analytics from './pages/Analytics'; // Import the new Analytics page
import AIInsights from './pages/AIInsights';
import Budget from './pages/Budget';
import RecurringTasks from './pages/RecurringTasks';
import './index.css';
import { ToastContainer } from 'react-toastify'; // Import ToastContainer
import 'react-toastify/dist/ReactToastify.css'; // Import Toastify CSS

// Helper component for protected routes
const ProtectedRoute = ({ element }) => {
  const token = localStorage.getItem('token');
  return token ? element : <Navigate to="/login" replace />;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const validateSession = async () => {
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');

      console.log('🔍 Validating session..., token exists:', !!token, 'user exists:', !!user);

      if (token && user) {
        try {
          // Validate token by making a request to /me endpoint
          const response = await fetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });

          console.log('🔍 Session validation response status:', response.status);

          if (response.ok) {
            const data = await response.json();
            if (data.success && data.user) {
              // Update user data in case anything changed
              localStorage.setItem('user', JSON.stringify(data.user));
              setIsAuthenticated(true);
              console.log('✅ Session validated successfully');
            } else {
              throw new Error('Invalid user data');
            }
          } else if (response.status === 401) {
            console.log('🔄 Token invalid, attempting refresh...');
            // Token expired or invalid, try to refresh
            try {
              const userData = JSON.parse(user);
              const refreshResponse = await fetch('/api/auth/refresh', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userId: userData.id })
              });

              if (refreshResponse.ok) {
                const refreshData = await refreshResponse.json();
                if (refreshData.success && refreshData.token) {
                  localStorage.setItem('token', refreshData.token);
                  localStorage.setItem('user', JSON.stringify(refreshData.user));
                  setIsAuthenticated(true);
                  console.log('✅ Session restored with refreshed token');
                } else {
                  throw new Error('Token refresh failed');
                }
              } else {
                throw new Error('Token refresh failed');
              }
            } catch (refreshError) {
              console.log('❌ Token refresh failed:', refreshError.message);
              throw refreshError;
            }
          } else {
            throw new Error(`Session validation failed: ${response.status}`);
          }
        } catch (error) {
          console.log('❌ Session validation failed:', error.message);
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setIsAuthenticated(false);
        }
      } else {
        console.log('ℹ️ No stored session found');
        setIsAuthenticated(false);
      }
      setLoading(false);
    };

    validateSession();
  }, []);

  // Function to handle logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-900 text-white">
        {isAuthenticated && (
          <Navbar
            isAuthenticated={isAuthenticated}
            setIsAuthenticated={setIsAuthenticated}
            onLogout={handleLogout}
          />
        )}

        <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={
              !isAuthenticated ?
                <Login setIsAuthenticated={setIsAuthenticated} /> :
                <Navigate to="/dashboard" replace />
            }
          />
          <Route
            path="/register"
            element={
              !isAuthenticated ?
                <Register setIsAuthenticated={setIsAuthenticated} /> :
                <Navigate to="/dashboard" replace />
            }
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute element={<Dashboard />} />
            }
          />
          <Route
            path="/create-task"
            element={
              <ProtectedRoute element={<CreateTask />} />
            }
          />
          <Route
            path="/availability"
            element={
              <ProtectedRoute element={<Availability />} />
            }
          />
          <Route
            path="/group-members"
            element={
              <ProtectedRoute element={<GroupMembers />} />
            }
          />
          <Route
            path="/join-group"
            element={
              <ProtectedRoute element={<JoinGroup />} />
            }
          />
          <Route
            path="/all-tasks"
            element={
              <ProtectedRoute element={<AllTasks />} />
            }
          />
          <Route
            path="/expenses"
            element={
              <ProtectedRoute element={<Expenses />} />
            }
          />
          <Route
            path="/settlement"
            element={<ProtectedRoute element={<Settlement />} />}
          />
          <Route
            path="/analytics"
            element={<ProtectedRoute element={<Analytics />} />}
          />
          <Route
            path="/ai-insights"
            element={<ProtectedRoute element={<AIInsights />} />}
          />
          <Route
            path="/budget"
            element={<ProtectedRoute element={<Budget />} />}
          />
          <Route
            path="/recurring-tasks"
            element={<ProtectedRoute element={<RecurringTasks />} />}
          />

          {/* Default redirect */}
          <Route
            path="/"
            element={
              <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
            }
          />
        </Routes>
      </div>
      <ToastContainer />
    </Router>
  );
}

export default App;