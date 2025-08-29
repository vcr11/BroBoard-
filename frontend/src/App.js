
import React, { createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import VerifyEmail from './pages/VerifyEmail';
import CreateTask from './pages/CreateTask';
import AllTasks from './pages/AllTasks';
import Expenses from './pages/Expenses';
import Analytics from './pages/Analytics';
import AIInsights from './pages/AIInsights';
import Settlement from './pages/Settlement';
import Communication from './pages/Communication';
import Availability from './pages/Availability';
import JoinGroup from './pages/JoinGroup';
import GroupMembers from './pages/GroupMembers';
import BusinessIntelligence from './pages/BusinessIntelligence';
import SmartAutomation from './pages/SmartAutomation';
import Budget from './pages/Budget';
import RecurringTasks from './pages/RecurringTasks';
import './index.css';

// Error boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('React Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
          <div className="glass-card p-8 max-w-md text-center">
            <h1 className="text-2xl font-bold text-red-500 mb-4">⚠️ App Error</h1>
            <p className="text-gray-600 mb-4">Something went wrong with the application.</p>
            <p className="text-sm text-gray-500 mb-6">{this.state.error?.message}</p>
            <button 
              onClick={() => window.location.reload()}
              className="btn-primary"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Page transition animations
const pageVariants = {
  initial: {
    opacity: 0,
    y: 20,
    scale: 0.98
  },
  in: {
    opacity: 1,
    y: 0,
    scale: 1
  },
  out: {
    opacity: 0,
    y: -20,
    scale: 1.02
  }
};

const pageTransition = {
  type: "tween",
  ease: "anticipate",
  duration: 0.4
};

// Animated page wrapper component
function AnimatedPage({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen"
    >
      {children}
    </motion.div>
  );
}

// Main routing component
function AppRoutes() {
  const location = useLocation();
  const token = localStorage.getItem('authToken');

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={
          <AnimatedPage>
            <Login />
          </AnimatedPage>
        } />
        <Route path="/register" element={
          <AnimatedPage>
            <Register />
          </AnimatedPage>
        } />
        <Route path="/forgot-password" element={
          <AnimatedPage>
            <ForgotPassword />
          </AnimatedPage>
        } />
        <Route path="/verify-email" element={
          <AnimatedPage>
            <VerifyEmail />
          </AnimatedPage>
        } />
        <Route path="/join-group" element={
          <AnimatedPage>
            <JoinGroup />
          </AnimatedPage>
        } />
        
        {/* Protected Routes with Navbar */}
        {token ? (
          <>
            <Route path="/" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Dashboard />
                </AnimatedPage>
              </div>
            } />
            <Route path="/dashboard" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Dashboard />
                </AnimatedPage>
              </div>
            } />
            <Route path="/create-task" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <CreateTask />
                </AnimatedPage>
              </div>
            } />
            <Route path="/all-tasks" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <AllTasks />
                </AnimatedPage>
              </div>
            } />
            <Route path="/expenses" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-emerald-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Expenses />
                </AnimatedPage>
              </div>
            } />
            <Route path="/analytics" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-cyan-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Analytics />
                </AnimatedPage>
              </div>
            } />
            <Route path="/ai-insights" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <AIInsights />
                </AnimatedPage>
              </div>
            } />
            <Route path="/business-intelligence" element={
              <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
                <Navbar />
                <AnimatedPage>
                  <BusinessIntelligence />
                </AnimatedPage>
              </div>
            } />
            <Route path="/smart-automation" element={
              <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
                <Navbar />
                <AnimatedPage>
                  <SmartAutomation />
                </AnimatedPage>
              </div>
            } />
            <Route path="/settlement" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Settlement />
                </AnimatedPage>
              </div>
            } />
            <Route path="/communication" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-rose-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Communication />
                </AnimatedPage>
              </div>
            } />
            <Route path="/availability" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-orange-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Availability />
                </AnimatedPage>
              </div>
            } />
            <Route path="/group-members" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-violet-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <GroupMembers />
                </AnimatedPage>
              </div>
            } />
            <Route path="/budget" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-green-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <Budget />
                </AnimatedPage>
              </div>
            } />
            <Route path="/recurring-tasks" element={
              <div className="min-h-screen bg-gradient-to-br from-slate-900 via-amber-900 to-slate-900">
                <Navbar />
                <AnimatedPage>
                  <RecurringTasks />
                </AnimatedPage>
              </div>
            } />
          </>
        ) : (
          // Redirect to login if no token
          <Route path="*" element={
            <AnimatedPage>
              <Login />
            </AnimatedPage>
          } />
        )}
      </Routes>
    </AnimatePresence>
  );
}

// Create app context with default value
const AppContext = createContext({
  user: null,
  setUser: () => {},
  theme: 'dark',
  setTheme: () => {},
  notifications: [],
  setNotifications: () => {}
});

// Custom hook to use app context safely
export const useAppContext = () => {
  const context = useContext(AppContext);
  // Return the context even if it's the default value
  return context || {
    user: null,
    setUser: () => {},
    theme: 'dark',
    setTheme: () => {},
    notifications: [],
    setNotifications: () => {}
  };
};

function App() {
  const [user, setUser] = React.useState(null);
  const [theme, setTheme] = React.useState('dark');
  const [notifications, setNotifications] = React.useState([]);

  const contextValue = {
    user,
    setUser,
    theme,
    setTheme,
    notifications,
    setNotifications
  };

  return (
    <ErrorBoundary>
      <AppContext.Provider value={contextValue}>
        <Router>
          <div className="App">
            <AppRoutes />
          </div>
        </Router>
      </AppContext.Provider>
    </ErrorBoundary>
  );
}

export default App;
