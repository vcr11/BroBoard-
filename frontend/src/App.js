import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastContainer } from 'react-toastify';

// Pages
import LandingPage from './pages/LandingPage'; // Import the LandingPage component
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AllTasks from './pages/AllTasks';
import Tasks from './pages/Tasks'; // Import the Tasks component
import CreateTask from './pages/CreateTask';
import Expenses from './pages/expenses/Expenses';
import Settlement from './pages/Settlement';
import Analytics from './pages/Analytics';
import GroupMembers from './pages/GroupMembers';
import AIInsights from './pages/AIInsights';
import GroupSelector from './pages/GroupSelector';
import JoinGroup from './pages/JoinGroup';
import GroupHome from './pages/GroupHome';
import AssignmentPlanner from './pages/AssignmentPlanner';
import AvailabilityEditor from './pages/AvailabilityEditor';
import TaskAssignment from './pages/TaskAssignment';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';

// Components
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import ChatSystem from './components/ChatSystem';
import AIChatBot from './components/AIChatBot';

import 'react-toastify/dist/ReactToastify.css';
import './index.css';

// Protected Route Component
const ProtectedRoute = ({ children, requiresGroup = false }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiresGroup) {
    const selectedGroupId = localStorage.getItem('selectedGroupId');
    if (!selectedGroupId) {
      return <Navigate to="/group-selector" replace />;
    }
  }

  return children;
};

// Group Layout Component
const GroupLayout = ({ children }) => {
  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
      <Sidebar />
      <div className="flex-1 flex flex-col ml-64">
        <TopBar />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

// Public Route Component (redirects to dashboard if already authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
};

// Main App Content (moved inside AuthProvider)
function AppContent() {
  const { user } = useAuth();
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Listen for chat open events from Navbar
  useEffect(() => {
    const handleOpenChat = () => {
      setIsChatOpen(true);
    };

    window.addEventListener('openChat', handleOpenChat);
    return () => window.removeEventListener('openChat', handleOpenChat);
  }, []);

  return (
    <Router>
      <div className="App">
        <Toast />
        <Routes>
          {/* Public Routes */}
          <Route
            path="/"
            element={
              <PublicRoute>
                <LandingPage />
              </PublicRoute>
            }
          />
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
          <Route
            path="/join/:joinCode"
            element={<JoinGroup />}
          />

          {/* Protected Routes */}
          <Route
            path="/group-selector"
            element={
              <ProtectedRoute>
                <GroupSelector />
              </ProtectedRoute>
            }
          />
          
          {/* Group Routes */}
          <Route
            path="/g/:groupId/home"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <GroupHome />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/g/:groupId/tasks"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <Tasks />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/g/:groupId/expenses"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <Expenses />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/g/:groupId/people"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <GroupMembers />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/g/:groupId/availability"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <AvailabilityEditor />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/g/:groupId/analytics"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <Analytics />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/g/:groupId/planner"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <AssignmentPlanner />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/g/:groupId/assignment"
            element={
              <ProtectedRoute requiresGroup>
                <GroupLayout>
                  <TaskAssignment />
                </GroupLayout>
              </ProtectedRoute>
            }
          />
          
          {/* Legacy Routes - Redirect to Group Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Navigate to="/group-selector" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <Navbar />
                <Tasks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create-task"
            element={
              <ProtectedRoute>
                <Navbar />
                <CreateTask />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expenses"
            element={
              <ProtectedRoute>
                <Navbar />
                <Expenses />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams"
            element={
              <ProtectedRoute>
                <Navbar />
                <GroupMembers />
              </ProtectedRoute>
            }
          />

          {/* Default redirect */}
          <Route path="*" element={<Navigate to="/group-selector" replace />} />
        </Routes>
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="dark"
        />

        {/* AI ChatBot - Only show when user is authenticated */}
        {user && <AIChatBot />}

        {/* Chat System - Only show when user is authenticated */}
        {user && (
          <ChatSystem 
            isOpen={isChatOpen} 
            onClose={() => setIsChatOpen(false)} 
          />
        )}
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;