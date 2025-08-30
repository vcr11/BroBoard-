import React, { useState, useEffect, useMemo } from 'react';
// import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  // const { user, token } = useAuth();
  const token = 'demo-token';

  const [tasks, setTasks] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  const user = useMemo(() => ({ 
    name: 'Demo User', 
    email: 'demo@example.com' 
  }), []);
  const isAuthenticated = true;
  const loading = false;
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalExpenses: 0
  });

  useEffect(() => {
    console.log('🎯 Dashboard rendered:', { 
      isAuthenticated, 
      user, 
      loading, 
      hasToken: !!token,
      userKeys: user ? Object.keys(user) : 'no user'
    });
  }, [isAuthenticated, user, loading, token]);


  useEffect(() => {
    if (isAuthenticated) {
      loadDashboardData();
    }
  }, [isAuthenticated]);

  const loadDashboardData = async () => {
    try {
      setDataLoading(true);
      // Simulate data loading for now
      setStats({
        totalTasks: 5,
        completedTasks: 3,
        pendingTasks: 2,
        totalExpenses: 150.50
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setDataLoading(false);
    }
  };

  // Show loading first, then check authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // Check for both token and user - sometimes user object is incomplete
  if (!isAuthenticated || (!user && !token)) {
    console.log('🚫 Authentication failed:', { isAuthenticated, hasUser: !!user, hasToken: !!token });
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view dashboard</div>
          <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Welcome back, {user?.name || user?.email || 'User'}! 👋
          </h1>
          <p className="text-gray-300 text-lg">Here's what's happening in your group today</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Total Tasks</h3>
            <p className="text-3xl font-bold">{stats.totalTasks}</p>
          </div>

          <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Completed</h3>
            <p className="text-3xl font-bold">{stats.completedTasks}</p>
          </div>

          <div className="bg-gradient-to-r from-yellow-600 to-yellow-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Pending</h3>
            <p className="text-3xl font-bold">{stats.pendingTasks}</p>
          </div>

          <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Total Expenses</h3>
            <p className="text-3xl font-bold">${stats.totalExpenses}</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <a 
              href="/create-task" 
              className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              📝 Create Task
            </a>
            <a 
              href="/expenses" 
              className="bg-green-600 hover:bg-green-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              💰 Add Expense
            </a>
            <a 
              href="/analytics" 
              className="bg-purple-600 hover:bg-purple-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              📊 View Analytics
            </a>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Recent Activity</h2>
          <div className="space-y-3">
            <div className="flex items-center text-gray-300">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              <span>Task "Clean kitchen" was completed</span>
            </div>
            <div className="flex items-center text-gray-300">
              <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
              <span>New expense added: Groceries $45.60</span>
            </div>
            <div className="flex items-center text-gray-300">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mr-3"></div>
              <span>Task "Take out trash" is due today</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;