import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';
import PredictiveAnalytics from '../components/PredictiveAnalytics';

function Dashboard() {
  const { user, token, isAuthenticated, loading: authLoading } = useAuth();
  const [stats, setStats] = useState({
    totalTasks: 0,
    activeTasks: 0,
    completedTasks: 0,
    pendingTasks: 0
  });
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (!isAuthenticated || !token) {
      console.log('Not authenticated, skipping dashboard data fetch');
      setLoading(false);
      return;
    }

    try {
      console.log('🔍 Fetching dashboard data for user:', user?.name);
      
      // Fetch tasks using the api wrapper
      const tasksResponse = await api.get('/tasks');
      console.log('🔍 Full API Response:', tasksResponse);
      const tasks = tasksResponse.data?.tasks || tasksResponse.data || [];

      console.log('✅ Fetched', tasks.length, 'tasks');

      setRecentTasks(tasks.slice(0, 3));
      setStats({
        totalTasks: tasks.length,
        activeTasks: tasks.filter(task => task.status === 'in_progress').length,
        completedTasks: tasks.filter(task => task.status === 'completed').length,
        pendingTasks: tasks.filter(task => task.status === 'pending').length
      });
    } catch (error) {
      console.error('❌ Error fetching dashboard data:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      console.error('❌ Error config:', error.config);
      // Set empty data on error
      setStats({
        totalTasks: 0,
        activeTasks: 0,
        completedTasks: 0,
        pendingTasks: 0
      });
      setRecentTasks([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, token, user]);

  useEffect(() => {
    if (!authLoading) {
      fetchDashboardData();
    }
  }, [fetchDashboardData, authLoading]);

  // Show loading while auth is being determined
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-600 text-xl mb-4">Please log in to access your dashboard</div>
          <Link to="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const completionRate = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

  const statCards = [
    {
      title: 'Total Tasks',
      value: stats.totalTasks,
      subtitle: 'Active assignments',
      icon: '📋',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600'
    },
    {
      title: 'In Progress',
      value: stats.activeTasks,
      subtitle: 'Currently working on',
      icon: '⏱️',
      color: 'from-amber-500 to-orange-500',
      bgColor: 'bg-amber-50',
      textColor: 'text-amber-600'
    },
    {
      title: 'Completed',
      value: stats.completedTasks,
      subtitle: `${completionRate}% completion rate`,
      icon: '✅',
      color: 'from-green-500 to-emerald-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600'
    },
    {
      title: 'Pending',
      value: stats.pendingTasks,
      subtitle: 'Awaiting action',
      icon: '⏳',
      color: 'from-purple-500 to-indigo-500',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600'
    }
  ];

  const quickActions = [
    {
      title: 'Create Task',
      description: 'Add a new task to your list',
      icon: '➕',
      color: 'from-green-500 to-emerald-600',
      link: '/create-task'
    },
    {
      title: 'Set Availability',
      description: 'Update your calendar',
      icon: '📅',
      color: 'from-blue-500 to-cyan-600',
      link: '/availability'
    },
    {
      title: 'View All Tasks',
      description: 'See all your assignments',
      icon: '📋',
      color: 'from-indigo-500 to-purple-600',
      link: '/all-tasks'
    },
    {
      title: 'View Group',
      description: 'Manage group members',
      icon: '👥',
      color: 'from-pink-500 to-rose-600',
      link: '/group-members'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header Section */}
      <motion.div 
        className="bg-white border-b border-gray-200"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <motion.h1 
                className="text-3xl font-bold text-gray-900"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                Welcome back, <span className="gradient-text">{user?.name || 'User'}!</span>
              </motion.h1>
              <motion.div 
                className="flex items-center gap-4 mt-2"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <span className="text-gray-600">Group: {user?.group_code}</span>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-sm text-green-600 font-medium">Connected</span>
                </div>
              </motion.div>
            </div>
            <motion.div 
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-xl shadow-lg"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <div className="text-right">
                <div className="text-2xl font-bold">{completionRate}%</div>
                <div className="text-sm opacity-90">Completion Rate</div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          {statCards.map((card, index) => (
            <motion.div
              key={card.title}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 * index }}
              whileHover={{ y: -2, scale: 1.02 }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 ${card.bgColor} rounded-xl flex items-center justify-center text-xl`}>
                  {card.icon}
                </div>
                <div className={`text-3xl font-bold ${card.textColor}`}>
                  {card.value}
                </div>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{card.title}</h3>
              <p className="text-sm text-gray-600">{card.subtitle}</p>
            </motion.div>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <motion.div 
            className="lg:col-span-2"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <span>🚀</span>
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {quickActions.map((action, index) => (
                  <motion.div
                    key={action.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1 * index }}
                  >
                    <Link
                      to={action.link}
                      className="block p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-all duration-300 group"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-10 h-10 bg-gradient-to-r ${action.color} rounded-lg flex items-center justify-center text-white text-lg shadow-sm`}>
                          {action.icon}
                        </div>
                        <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                          {action.title}
                        </h3>
                      </div>
                      <p className="text-sm text-gray-600">{action.description}</p>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Recent Tasks */}
          <motion.div 
            className="lg:col-span-1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                  <span>📋</span>
                  Recent Tasks
                </h2>
                <Link 
                  to="/all-tasks" 
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  View all
                </Link>
              </div>
              <div className="space-y-3">
                {recentTasks.length > 0 ? (
                  recentTasks.map((task, index) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.1 * index }}
                      className="p-3 bg-gray-50 rounded-lg border border-gray-100"
                    >
                      <h4 className="font-medium text-gray-900 text-sm">{task.title}</h4>
                      <p className="text-xs text-gray-600 mt-1">{task.description?.substring(0, 50)}...</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className={`status-badge ${
                          task.status === 'completed' ? 'status-success' :
                          task.status === 'in_progress' ? 'status-warning' : 'status-info'
                        }`}>
                          {task.status?.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-gray-500">
                          {task.priority} priority
                        </span>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-2">📝</div>
                    <p className="text-gray-600 text-sm">No tasks yet</p>
                    <Link 
                      to="/create-task" 
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-2 inline-block"
                    >
                      Create your first task
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>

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
}

export default Dashboard;