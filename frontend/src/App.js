
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';

// Import all pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AllTasks from './pages/AllTasks';
import CreateTask from './pages/CreateTask';
import Analytics from './pages/Analytics';
import Expenses from './pages/Expenses';
import GroupMembers from './pages/GroupMembers';
import Budget from './pages/Budget';
import Availability from './pages/Availability';
import Communication from './pages/Communication';
import Settlement from './pages/Settlement';
import RecurringTasks from './pages/RecurringTasks';
import SmartAutomation from './pages/SmartAutomation';
import AIInsights from './pages/AIInsights';
import BusinessIntelligence from './pages/BusinessIntelligence';
import ForgotPassword from './pages/ForgotPassword';
import VerifyEmail from './pages/VerifyEmail';
import JoinGroup from './pages/JoinGroup';

// Loading spinner component
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-900">
    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500"></div>
  </div>
);

// Protected Route component - moved inside AuthProvider scope
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Public Route component (redirects to dashboard if authenticated) - moved inside AuthProvider scope
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
};

// App Routes component
const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      } />
      <Route path="/register" element={
        <PublicRoute>
          <Register />
        </PublicRoute>
      } />
      <Route path="/forgot-password" element={
        <PublicRoute>
          <ForgotPassword />
        </PublicRoute>
      } />
      <Route path="/verify-email" element={
        <PublicRoute>
          <VerifyEmail />
        </PublicRoute>
      } />
      <Route path="/join-group" element={
        <PublicRoute>
          <JoinGroup />
        </PublicRoute>
      } />

      {/* Protected Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />
      <Route path="/tasks" element={
        <ProtectedRoute>
          <AllTasks />
        </ProtectedRoute>
      } />
      <Route path="/create-task" element={
        <ProtectedRoute>
          <CreateTask />
        </ProtectedRoute>
      } />
      <Route path="/analytics" element={
        <ProtectedRoute>
          <Analytics />
        </ProtectedRoute>
      } />
      <Route path="/expenses" element={
        <ProtectedRoute>
          <Expenses />
        </ProtectedRoute>
      } />
      <Route path="/group" element={
        <ProtectedRoute>
          <GroupMembers />
        </ProtectedRoute>
      } />
      <Route path="/budget" element={
        <ProtectedRoute>
          <Budget />
        </ProtectedRoute>
      } />
      <Route path="/availability" element={
        <ProtectedRoute>
          <Availability />
        </ProtectedRoute>
      } />
      <Route path="/communication" element={
        <ProtectedRoute>
          <Communication />
        </ProtectedRoute>
      } />
      <Route path="/settlement" element={
        <ProtectedRoute>
          <Settlement />
        </ProtectedRoute>
      } />
      <Route path="/recurring-tasks" element={
        <ProtectedRoute>
          <RecurringTasks />
        </ProtectedRoute>
      } />
      <Route path="/smart-automation" element={
        <ProtectedRoute>
          <SmartAutomation />
        </ProtectedRoute>
      } />
      <Route path="/ai-insights" element={
        <ProtectedRoute>
          <AIInsights />
        </ProtectedRoute>
      } />
      <Route path="/business-intelligence" element={
        <ProtectedRoute>
          <BusinessIntelligence />
        </ProtectedRoute>
      } />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

// Main App component
function App() {
  console.log('✅ React app initialized successfully');
  
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <div className="App">
            <AppRoutes />
          </div>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
