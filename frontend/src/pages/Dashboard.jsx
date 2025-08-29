import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';
import PredictiveAnalytics from '../components/PredictiveAnalytics';

const Dashboard = () => {
  const { user, isAuthenticated, token } = useAuth();
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalExpenses: 0,
  });
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchDashboardData();
    }
  }, [isAuthenticated, token]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔍 Fetching dashboard data for user:', user?.name);
      console.log('🔍 Token available:', !!token);
      console.log('🔍 Making API call to /tasks');

      // Fetch tasks
      const tasksResponse = await api.get('/tasks').catch(err => {
        console.error('❌ Tasks API error:', err.response?.data || err.message);
        return { data: [] };
      });

      console.log('🔍 API Response:', tasksResponse);

      const tasks = Array.isArray(tasksResponse.data) ? tasksResponse.data : 
                   tasksResponse.data?.tasks ? tasksResponse.data.tasks : [];

      console.log('✅ Fetched', tasks.length, 'tasks:', tasks);

      // Fetch expenses
      const expensesResponse = await api.get('/expense').catch(err => {
        console.error('❌ Expenses API error:', err.response?.data || err.message);
        return { data: [] };
      });

      const expenses = Array.isArray(expensesResponse.data) ? expensesResponse.data :
                     expensesResponse.data?.expenses ? expensesResponse.data.expenses : [];

      console.log('✅ Fetched', expenses.length, 'expenses');

      // Calculate stats
      const completedTasks = tasks.filter(task => task.status === 'completed').length;
      const pendingTasks = tasks.filter(task => task.status !== 'completed').length;
      const totalExpenses = expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0);

      setRecentTasks(tasks.slice(0, 3));
      setStats({
        totalTasks: tasks.length,
        completedTasks,
        pendingTasks,
        totalExpenses,
      });

      console.log('📊 Dashboard stats calculated:', {
        totalTasks: tasks.length,
        completedTasks,
        pendingTasks,
        totalExpenses
      });

    } catch (error) {
      console.error('❌ Error fetching dashboard data:', error);
      console.error('❌ Error details:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);

      setError('Failed to load dashboard data');

      // Set empty data on error
      setStats({
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        totalExpenses: 0,
      });
      setRecentTasks([]);
    } finally {
      setLoading(false);
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-500 mx-auto"></div>
          <div className="text-white text-xl mt-4">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-xl mb-4">⚠️ {error}</div>
          <button
            onClick={fetchDashboardData}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Section */}
        <motion.div 
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl font-bold text-white mb-4">
            Welcome back, {user?.name || 'User'}! 👋
          </h1>
          <p className="text-gray-300 text-lg">
            Here's what's happening in your household
          </p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div 
            className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              📋 Total Tasks
            </h3>
            <p className="text-3xl font-bold">{stats.totalTasks}</p>
          </motion.div>

          <motion.div 
            className="bg-gradient-to-r from-green-600 to-green-700 rounded-xl p-6 text-white"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              ✅ Completed
            </h3>
            <p className="text-3xl font-bold">{stats.completedTasks}</p>
          </motion.div>

          <motion.div 
            className="bg-gradient-to-r from-yellow-600 to-yellow-700 rounded-xl p-6 text-white"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              ⏳ Pending
            </h3>
            <p className="text-3xl font-bold">{stats.pendingTasks}</p>
          </motion.div>

          <motion.div 
            className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl p-6 text-white"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              💰 Total Expenses
            </h3>
            <p className="text-3xl font-bold">${stats.totalExpenses.toFixed(2)}</p>
          </motion.div>
        </div>

        {/* Recent Tasks */}
        <motion.div 
          className="bg-gray-800 rounded-xl p-6 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            📝 Recent Tasks
          </h2>

          {recentTasks.length > 0 ? (
            <div className="space-y-4">
              {recentTasks.map((task, index) => (
                <div key={task.id || index} className="bg-gray-700 rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-white font-semibold">{task.title || 'Untitled Task'}</h3>
                    <p className="text-gray-300 text-sm">{task.description || 'No description'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      task.status === 'completed' 
                        ? 'bg-green-600 text-white' 
                        : task.status === 'in_progress'
                        ? 'bg-yellow-600 text-white'
                        : 'bg-gray-600 text-white'
                    }`}>
                      {task.status || 'pending'}
                    </span>
                    <span className="text-gray-400 text-sm">
                      {task.assignee || 'Unassigned'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-gray-400 text-lg mb-2">📋 No tasks yet</div>
              <p className="text-gray-500 mb-4">Start by creating your first task!</p>
              <a 
                href="/create-task" 
                className="inline-block px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Create Task
              </a>
            </div>
          )}
        </motion.div>

        {/* AI Insights Section */}
        <motion.div 
          className="mt-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <PredictiveAnalytics />
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;