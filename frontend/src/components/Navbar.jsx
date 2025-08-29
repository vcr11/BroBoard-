import React, { useState, useEffect, useRef } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';

import SmartNotifications from './SmartNotifications';
import { checkConnection } from '../api/api';

function Navbar({ isAuthenticated, setIsAuthenticated, onLogout }) {
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
    navigate('/login');
  };

  useEffect(() => {
    // Get user from localStorage
    // setUser(JSON.parse(storedUser)); // Removed as setUser is no longer used

    // Check connection status
    const checkConnectionStatus = async () => {
      try {
        const result = await checkConnection();
        setConnectionStatus(result.connected ? 'connected' : 'disconnected');
      } catch (error) {
        setConnectionStatus('disconnected');
      }
    };

    checkConnectionStatus();

    // Check connection every 30 seconds
    const intervalId = setInterval(checkConnectionStatus, 30000);

    // Close menu when clicking outside
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        // setShowUserMenu(false); // Removed as setShowUserMenu is no longer used
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      clearInterval(intervalId);
    };
  }, []);


  if (!isAuthenticated) {
    return null;
  }

  return (
    <nav className="bg-gray-800 border-b border-gray-700">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <RouterLink to="/dashboard" className="text-white text-xl font-bold">
              BroBoard
            </RouterLink>
          </div>

          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              <RouterLink
                to="/dashboard"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Dashboard
              </RouterLink>
              <RouterLink
                to="/create-task"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Create Task
              </RouterLink>
              <RouterLink
                to="/all-tasks"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                All Tasks
              </RouterLink>
              <RouterLink
                to="/recurring-tasks"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Recurring
              </RouterLink>
              <RouterLink
                to="/availability"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Availability
              </RouterLink>
              <RouterLink to="/expenses" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                    Expenses
                  </RouterLink>
                  <RouterLink to="/settlement" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                    Settlement
                  </RouterLink>
                  <RouterLink to="/analytics" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                    Analytics
                  </RouterLink>
              <RouterLink to="/group-members" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                Group
              </RouterLink>
              <RouterLink to="/ai-insights" className="text-white hover:text-purple-300 transition-colors">
              🤖 AI Insights
            </RouterLink>
            <RouterLink to="/neural-ai" className="text-white hover:text-purple-300 transition-colors">
              🧠 Neural AI
            </RouterLink>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Connection Status */}
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-400 animate-pulse' :
                connectionStatus === 'disconnected' ? 'bg-red-400' :
                'bg-yellow-400 animate-pulse'
              }`}></div>
              <span className={`text-xs hidden sm:block ${
                connectionStatus === 'connected' ? 'text-green-400' :
                connectionStatus === 'disconnected' ? 'text-red-400' :
                'text-yellow-400'
              }`}>
                {connectionStatus === 'connected' ? 'Connected' :
                 connectionStatus === 'disconnected' ? 'Disconnected' :
                 'Connecting...'}
              </span>
            </div>

            <SmartNotifications />
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className="md:hidden">
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
          <RouterLink
            to="/dashboard"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Dashboard
          </RouterLink>
          <RouterLink
            to="/create-task"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Create Task
          </RouterLink>
          <RouterLink
            to="/all-tasks"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            All Tasks
          </RouterLink>
          <RouterLink
            to="/recurring-tasks"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Recurring
          </RouterLink>
          <RouterLink
            to="/availability"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Availability
          </RouterLink>
          <RouterLink
            to="/expenses"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Expenses
          </RouterLink>
          <RouterLink
            to="/settlement"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Settlement
          </RouterLink>
          <RouterLink
            to="/analytics"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Analytics
          </RouterLink>
          <RouterLink
            to="/group-members"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition-colors"
          >
            Group
          </RouterLink>
          <RouterLink to="/ai-insights" className="text-white hover:text-purple-300 transition-colors">
              🤖 AI Insights
            </RouterLink>
            <RouterLink to="/neural-ai" className="text-white hover:text-purple-300 transition-colors">
              🧠 Neural AI
            </RouterLink>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;