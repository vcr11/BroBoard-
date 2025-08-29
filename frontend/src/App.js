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


// Main App component
function App() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  } 


  return (
    <ErrorBoundary>
        <Router>
          {/* AuthProvider wrapper removed as it's handled in index.js */}
            <div className="App">
              <Suspense fallback={<LoadingSpinner />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/login" element={
                    isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
                  } />
                  <Route path="/register" element={
                    isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />
                  } />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/join/:token" element={<JoinGroup />} />

                  {/* Protected Routes - Show login redirect for unauthenticated users */}
                  <Route path="/dashboard" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <Dashboard />
                  } />
                  <Route path="/tasks" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <AllTasks />
                  } />
                  <Route path="/create-task" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <CreateTask />
                  } />
                  <Route path="/analytics" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <Analytics />
                  } />
                  <Route path="/expenses" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <Expenses />
                  } />
                  <Route path="/group" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <GroupMembers />
                  } />
                  <Route path="/budget" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <Budget />
                  } />
                  <Route path="/availability" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <Availability />
                  } />
                  <Route path="/communication" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <Communication />
                  } />
                  <Route path="/settlement" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <Settlement />
                  } />
                  <Route path="/recurring-tasks" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <RecurringTasks />
                  } />
                  <Route path="/smart-automation" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <SmartAutomation />
                  } />
                  <Route path="/ai-insights" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <AIInsights />
                  } />
                  <Route path="/business-intelligence" element={
                    !isAuthenticated ? <Navigate to="/login" replace /> : <BusinessIntelligence />
                  } />

                  {/* Default redirects */}
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense>
            </div>
          {/* AuthProvider wrapper removed */}
        </Router>
    </ErrorBoundary>
  );
}

export default App;