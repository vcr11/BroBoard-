import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AllTasks from './pages/AllTasks';
import CreateTask from './pages/CreateTask';
import RecurringTasks from './pages/RecurringTasks';
import Expenses from './pages/Expenses';
import Availability from './pages/Availability';
import AIInsights from './pages/AIInsights';
import Analytics from './pages/Analytics';
import GroupMembers from './pages/GroupMembers';
import JoinGroup from './pages/JoinGroup';
import './index.css';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

// Component to handle routing logic within AuthProvider
const AppContent = () => {
  const authContext = useAuth();

  if (!authContext) {
    return <div>Loading authentication...</div>;
  }

  const { user, loading } = authContext;

  // Optionally, you can show a loading indicator if auth state is not ready
  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="App">
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/join/:code" element={<JoinGroup />} />

        {/* Protected Routes */}
        <Route path="/" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <Dashboard />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <Dashboard />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/tasks" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <AllTasks />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/create-task" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <CreateTask />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/recurring-tasks" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <RecurringTasks />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/expenses" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <Expenses />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/availability" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <Availability />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/ai-insights" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <AIInsights />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/analytics" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <Analytics />
            </div>
          </ProtectedRoute>
        } />

        <Route path="/group" element={
          <ProtectedRoute>
            <div>
              <Navbar />
              <GroupMembers />
            </div>
          </ProtectedRoute>
        } />

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}


function App() {
  console.log('✅ React app initialized successfully');

  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;