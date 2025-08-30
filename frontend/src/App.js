import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AllTasks from './pages/AllTasks';
import CreateTask from './pages/CreateTask';
import Expenses from './pages/Expenses';
import Analytics from './pages/Analytics';
import AIInsights from './pages/AIInsights';
import GroupMembers from './pages/GroupMembers';
import Settlement from './pages/Settlement';
import RecurringTasks from './pages/RecurringTasks';
import Availability from './pages/Availability';
import './index.css';

// Protected Route component
const ProtectedRoute = ({ children }) => {
  // const { isAuthenticated, loading } = useAuth();
  const isAuthenticated = true;
  const loading = false;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Public Route component
const PublicRoute = ({ children }) => {
  // const { isAuthenticated, loading } = useAuth();
  const isAuthenticated = false;
  const loading = false;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
};

// Inner app component that uses Auth context
const AppContent = () => {
  // const { isAuthenticated } = useAuth();
  const isAuthenticated = true;

  return (
    <>
      {isAuthenticated && <Navbar />}
      <Routes>
        {/* Public routes */}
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

        {/* Protected routes */}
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
        <Route path="/expenses" element={
          <ProtectedRoute>
            <Expenses />
          </ProtectedRoute>
        } />
        <Route path="/analytics" element={
          <ProtectedRoute>
            <Analytics />
          </ProtectedRoute>
        } />
        <Route path="/ai-insights" element={
          <ProtectedRoute>
            <AIInsights />
          </ProtectedRoute>
        } />
        <Route path="/group" element={
          <ProtectedRoute>
            <GroupMembers />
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
        <Route path="/availability" element={
          <ProtectedRoute>
            <Availability />
          </ProtectedRoute>
        } />

        {/* Default redirect */}
        <Route path="/" element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
        } />

        {/* Catch all route */}
        <Route path="*" element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
        } />
      </Routes>
    </>
  );
}

function App() {
  // Add a safety check to ensure React is properly loaded
  if (typeof React === 'undefined' || typeof React.createContext === 'undefined') {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <h1 className="text-2xl font-bold mb-4">Loading Error</h1>
          <p className="mb-4">React is not properly loaded</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  return (
    // <AuthProvider>
      <Router>
        <div className="App min-h-screen bg-gray-900">
          <AppContent />
        </div>
      </Router>
    // </AuthProvider>
  );
}

export default App;