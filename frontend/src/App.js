
import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { useAuth } from './contexts/AuthContext';

// Loading component
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-900">
    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500"></div>
  </div>
);

// Lazy load components
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const AllTasks = React.lazy(() => import('./pages/AllTasks'));
const CreateTask = React.lazy(() => import('./pages/CreateTask'));
const Analytics = React.lazy(() => import('./pages/Analytics'));
const Expenses = React.lazy(() => import('./pages/Expenses'));
const GroupMembers = React.lazy(() => import('./pages/GroupMembers'));
const Budget = React.lazy(() => import('./pages/Budget'));
const Availability = React.lazy(() => import('./pages/Availability'));
const Communication = React.lazy(() => import('./pages/Communication'));
const Settlement = React.lazy(() => import('./pages/Settlement'));
const RecurringTasks = React.lazy(() => import('./pages/RecurringTasks'));
const SmartAutomation = React.lazy(() => import('./pages/SmartAutomation'));
const AIInsights = React.lazy(() => import('./pages/AIInsights'));
const BusinessIntelligence = React.lazy(() => import('./pages/BusinessIntelligence'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const VerifyEmail = React.lazy(() => import('./pages/VerifyEmail'));
const JoinGroup = React.lazy(() => import('./pages/JoinGroup'));

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Public Route Component
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

// Main App component
function App() {
  const { loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <ErrorBoundary>
      <Router>
        <div className="App">
          <Suspense fallback={<LoadingSpinner />}>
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
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/join/:token" element={<JoinGroup />} />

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

              {/* Default redirects */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
