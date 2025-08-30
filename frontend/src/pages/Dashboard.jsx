
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const [dataLoading, setDataLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalExpenses: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!isAuthenticated || !user) {
        setDataLoading(false);
        return;
      }

      try {
        setDataLoading(true);
        setError('');

        const [tasksResponse, expensesResponse] = await Promise.all([
          fetch('/api/tasks', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'application/json'
            }
          }),
          fetch('/api/expenses', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'application/json'
            }
          })
        ]);

        let tasks = [];
        let expenses = [];

        if (tasksResponse.ok) {
          const tasksData = await tasksResponse.json();
          tasks = tasksData.tasks || tasksData || [];
        }

        if (expensesResponse.ok) {
          const expensesData = await expensesResponse.json();
          expenses = expensesData.expenses || expensesData || [];
        }

        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(task => task.status === 'completed').length;
        const pendingTasks = tasks.filter(task => task.status === 'pending').length;
        const totalExpenses = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);

        setStats({
          totalTasks,
          completedTasks,
          pendingTasks,
          totalExpenses
        });

        const activity = [];

        tasks.slice(0, 3).forEach(task => {
          activity.push({
            id: `task-${task.id}`,
            type: 'task',
            message: `Task "${task.title}" ${task.status === 'completed' ? 'was completed' : 'is pending'}`,
            timestamp: task.created_at,
            status: task.status,
            icon: task.status === 'completed' ? '✅' : '⏳'
          });
        });

        expenses.slice(0, 3).forEach(expense => {
          activity.push({
            id: `expense-${expense.id}`,
            type: 'expense',
            message: `New expense: ${expense.description} $${parseFloat(expense.amount).toFixed(2)}`,
            timestamp: expense.created_at,
            status: 'expense',
            icon: '💰'
          });
        });

        activity.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setRecentActivity(activity.slice(0, 5));

      } catch (error) {
        console.error('Dashboard fetch error:', error);
        setError('Failed to load dashboard data');
        setStats({
          totalTasks: 0,
          completedTasks: 0,
          pendingTasks: 0,
          totalExpenses: 0
        });
        setRecentActivity([]);
      } finally {
        setDataLoading(false);
      }
    };

    if (isAuthenticated && user) {
      fetchDashboardData();
    } else {
      setDataLoading(false);
    }
  }, [isAuthenticated, user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 mx-auto mb-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
          <div className="text-gray-600 text-sm">Loading BroBoard...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="text-6xl mb-6">🔐</div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Authentication Required</h2>
          <p className="text-gray-600 mb-6">Please sign in to access your dashboard</p>
          <a 
            href="/login" 
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Sign In to Continue
          </a>
        </div>
      </div>
    );
  }

  const StatCard = ({ title, value, description, color, delay }) => (
    <motion.div
      className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: delay }}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mb-1">
            {dataLoading ? (
              <div className="w-16 h-8 bg-gray-200 rounded animate-pulse"></div>
            ) : (
              typeof value === 'number' && title.includes('Expenses') ? `$${value.toFixed(2)}` : value
            )}
          </p>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
          <span className="text-lg">
            {title.includes('Total Tasks') ? '📋' :
             title.includes('Completed') ? '✅' :
             title.includes('Pending') ? '⏳' : '💰'}
          </span>
        </div>
      </div>
    </motion.div>
  );

  const QuickActionButton = ({ href, icon, label, description, color }) => (
    <a
      href={href}
      className="group block p-4 bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200"
    >
      <div className="flex items-center space-x-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform ${color}`}>
          <span className="text-lg">{icon}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">{label}</p>
          <p className="text-xs text-gray-500">{description}</p>
        </div>
        <div className="text-gray-400 group-hover:text-gray-600 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </a>
  );

  const ActivityItem = ({ activity, index }) => (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="flex items-center space-x-3 py-3 px-2 hover:bg-gray-50 rounded-md transition-colors"
    >
      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
        <span className="text-sm">{activity.icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-900">{activity.message}</p>
        <p className="text-xs text-gray-500">
          {new Date(activity.timestamp).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      </div>
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
        activity.status === 'completed' ? 'bg-green-500' :
        activity.status === 'expense' ? 'bg-blue-500' :
        activity.status === 'pending' ? 'bg-orange-500' : 'bg-gray-400'
      }`} />
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name}
              </h1>
              <p className="text-gray-600 mt-1">Here's what's happening with your tasks and expenses</p>
            </div>
            {user?.group_code && (
              <div className="bg-white px-4 py-2 rounded-lg border border-gray-200 shadow-sm">
                <span className="text-sm text-gray-500">Group: </span>
                <span className="text-sm font-semibold text-gray-900">{user.group_code}</span>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <div className="w-5 h-5 text-red-400 mr-3">⚠️</div>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Tasks"
            value={stats.totalTasks}
            description="All assigned tasks"
            color="bg-blue-50"
            delay={0}
          />
          <StatCard
            title="Completed"
            value={stats.completedTasks}
            description="Tasks finished"
            color="bg-green-50"
            delay={0.1}
          />
          <StatCard
            title="Pending"
            value={stats.pendingTasks}
            description="Awaiting completion"
            color="bg-orange-50"
            delay={0.2}
          />
          <StatCard
            title="Total Expenses"
            value={stats.totalExpenses}
            description="This month"
            color="bg-purple-50"
            delay={0.3}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <QuickActionButton
                  href="/create-task"
                  icon="📝"
                  label="Create Task"
                  description="Add a new task"
                  color="bg-blue-50"
                />
                <QuickActionButton
                  href="/expenses"
                  icon="💳"
                  label="Add Expense"
                  description="Record an expense"
                  color="bg-purple-50"
                />
                <QuickActionButton
                  href="/analytics"
                  icon="📊"
                  label="View Analytics"
                  description="See insights"
                  color="bg-green-50"
                />
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-gray-500 font-medium">Live</span>
                </div>
              </div>

              <div className="space-y-0">
                <AnimatePresence>
                  {dataLoading ? (
                    <div className="py-8 text-center">
                      <div className="w-6 h-6 mx-auto border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mb-3"></div>
                      <p className="text-sm text-gray-500">Loading activity...</p>
                    </div>
                  ) : recentActivity.length === 0 ? (
                    <div className="py-8 text-center">
                      <div className="text-3xl mb-3">📝</div>
                      <p className="text-sm text-gray-500 font-medium">No recent activity</p>
                      <p className="text-xs text-gray-400 mt-1">Complete tasks and add expenses to see updates here</p>
                    </div>
                  ) : (
                    recentActivity.map((activity, index) => (
                      <ActivityItem key={activity.id} activity={activity} index={index} />
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
