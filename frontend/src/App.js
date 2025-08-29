
import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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

// Default context values
const defaultContextValue = {
  user: null,
  setUser: () => {},
  theme: 'dark',
  setTheme: () => {},
  notifications: [],
  setNotifications: () => {},
  isInitialized: false
};

// Create app context with default values
const AppContext = createContext(defaultContextValue);

// Custom hook to use app context safely with comprehensive error handling
export const useAppContext = () => {
  try {
    const context = useContext(AppContext);
    
    // Always return a valid object, even if context is null
    if (!context) {
      console.warn('useAppContext called outside of AppContext.Provider, using default values');
      return defaultContextValue;
    }
    
    return context;
  } catch (error) {
    console.error('Error in useAppContext:', error);
    return defaultContextValue;
  }
};

// Context Provider Component
const AppContextProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [notifications, setNotifications] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize context on mount
  useEffect(() => {
    try {
      // Check for stored user data
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        setUser(userData);
      }
      
      // Check for stored theme
      const storedTheme = localStorage.getItem('theme');
      if (storedTheme) {
        setTheme(storedTheme);
      }
      
      setIsInitialized(true);
    } catch (error) {
      console.error('Error initializing app context:', error);
      setIsInitialized(true); // Still mark as initialized to prevent infinite loading
    }
  }, []);

  const contextValue = useMemo(() => ({
    user,
    setUser: (newUser) => {
      try {
        setUser(newUser);
        if (newUser) {
          localStorage.setItem('user', JSON.stringify(newUser));
        } else {
          localStorage.removeItem('user');
        }
      } catch (error) {
        console.error('Error setting user:', error);
      }
    },
    theme,
    setTheme: (newTheme) => {
      try {
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
      } catch (error) {
        console.error('Error setting theme:', error);
      }
    },
    notifications,
    setNotifications: (newNotifications) => {
      try {
        if (typeof newNotifications === 'function') {
          setNotifications(prev => {
            const result = newNotifications(prev || []);
            return Array.isArray(result) ? result : [];
          });
        } else {
          setNotifications(Array.isArray(newNotifications) ? newNotifications : []);
        }
      } catch (error) {
        console.error('Error setting notifications:', error);
      }
    },
    isInitialized
  }), [user, theme, notifications, isInitialized]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// Error boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('React Error Boundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-8 max-w-md text-center">
            <h1 className="text-2xl font-bold text-red-400 mb-4">⚠️ App Error</h1>
            <p className="text-gray-300 mb-4">Something went wrong with the application.</p>
            <p className="text-sm text-gray-400 mb-6">{this.state.error?.message}</p>
            <div className="space-y-2">
              <button 
                onClick={() => window.location.reload()}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Reload App
              </button>
              <button 
                onClick={() => {
                  localStorage.clear();
                  window.location.reload();
                }}
                className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors text-sm"
              >
                Clear Data & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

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

// Loading component
function AppLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
        <div className="text-white text-lg font-semibold">Loading BroBoard...</div>
        <div className="text-purple-300 text-sm mt-2">Initializing your workspace</div>
      </div>
    </div>
  );
}

// Main routing component
function AppRoutes() {
  const location = useLocation();
  const { isInitialized } = useAppContext();
  const token = localStorage.getItem('authToken');

  if (!isInitialized) {
    return <AppLoading />;
  }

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

function App() {
  return (
    <ErrorBoundary>
      <AppContextProvider>
        <Router>
          <div className="App">
            <AppRoutes />
          </div>
        </Router>
      </AppContextProvider>
    </ErrorBoundary>
  );
}

export default App;
