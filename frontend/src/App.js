import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import { forceAuthReset } from './utils/authUtils';
import { initStorageMonitor, logCurrentStorage } from './utils/storageMonitor'; // Import storage monitor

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
  // Comprehensive demo token cleanup
  const clearDemoTokens = () => {
    console.log('🧹 Starting comprehensive demo token cleanup');
    let foundDemoData = false;

    // Log current storage before any potential clearing
    logCurrentStorage();

    // Check all localStorage keys for demo/test data
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const value = localStorage.getItem(key);
      if (value && (
        value === 'demo-token' || 
        value === 'test-token' || 
        value.startsWith('demo-') || 
        value.startsWith('test-') ||
        value.includes('demo') ||
        value.includes('test')
      )) {
        console.log('❌ Found demo data:', key, '=', value);
        foundDemoData = true;
        // Log specific problematic item
        console.log(`😈 Potential demo token found: Key='${key}', Value='${value}'`);
      }
    }

    if (foundDemoData) {
      console.log('🧹 Clearing ALL storage due to demo data');
      localStorage.clear();
      sessionStorage.clear();
      console.log('✅ Storage cleared.');
    } else {
      console.log('✅ No demo data found to clear.');
    }

    console.log('✅ Demo token cleanup completed');
  };

  // Main effect to manage auth and storage
  React.useEffect(() => {
    console.log('🚀 App component mounted. Initializing cleanup and monitoring.');
    
    // Run immediate demo token cleanup
    const immediateCleanup = () => {
      const token = localStorage.getItem('token');
      if (token === 'demo-token' || token === 'test-token' || 
          (token && (token.startsWith('demo-') || token.startsWith('test-')))) {
        console.error('🚨 Found demo token on app start, clearing everything');
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = '/login';
        return;
      }
    };
    
    immediateCleanup();
    forceAuthReset(); // Keep existing auth reset
    clearDemoTokens(); // Add demo token cleanup
    
    // Initialize storage monitor for real-time logging
    initStorageMonitor();
    console.log('📦 Storage monitor initialized.');

  }, []);

  return (
    <ErrorBoundary>
        <Router>
          <AuthProvider>
            <div className="App">
              <Suspense fallback={<LoadingSpinner />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/join-group" element={<JoinGroup />} />

                  {/* Protected Routes */}
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/tasks" element={<AllTasks />} />
                  <Route path="/create-task" element={<CreateTask />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/expenses" element={<Expenses />} />
                  <Route path="/group" element={<GroupMembers />} />
                  <Route path="/budget" element={<Budget />} />
                  <Route path="/availability" element={<Availability />} />
                  <Route path="/communication" element={<Communication />} />
                  <Route path="/settlement" element={<Settlement />} />
                  <Route path="/recurring-tasks" element={<RecurringTasks />} />
                  <Route path="/smart-automation" element={<SmartAutomation />} />
                  <Route path="/ai-insights" element={<AIInsights />} />
                  <Route path="/business-intelligence" element={<BusinessIntelligence />} />

                  {/* Default redirects */}
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense>
            </div>
          </AuthProvider>
        </Router>
    </ErrorBoundary>
  );
}

export default App;