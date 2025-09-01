import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardWidget from '../components/DashboardWidget';
import AIWidget from '../components/AIWidget';
import AIChatBot from '../components/AIChatBot';
import ChatSystem from '../components/ChatSystem'; // Assuming ChatSystem component exists
import { useAuth } from '../contexts/AuthContext';
import config from '../config/config';

const Dashboard = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const [dataLoading, setDataLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalExpenses: 0,
    weeklyProgress: 0,
    monthlyBudget: 2000,
    spentThisMonth: 0,
    avgTaskCompletionTime: 0,
    productivityScore: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [smartSuggestions, setSmartSuggestions] = useState([]);
  const [error, setError] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setTimeOfDay('morning');
    else if (hour < 18) setTimeOfDay('afternoon');
    else setTimeOfDay('evening');
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!isAuthenticated || !user) {
        setDataLoading(false);
        return;
      }

      try {
        setDataLoading(true);
        setError('');

        // Get selected group ID
        const selectedGroupId = localStorage.getItem('selectedGroupId');
        if (!selectedGroupId) {
          // Redirect to group selector if no group selected
          window.location.href = '/group-selector';
          return;
        }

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

        // Calculate advanced metrics
        const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
        const weeklyProgress = Math.min(completionRate, 100);
        const productivityScore = Math.round((completionRate + (totalTasks > 0 ? 50 : 0)) / 1.5);

        // Generate weekly data for chart
        const weeklyChartData = Array.from({ length: 7 }, (_, i) => ({
          day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i],
          completed: Math.floor(Math.random() * 5) + 1,
          created: Math.floor(Math.random() * 3) + 2
        }));

        // Generate smart suggestions
        const suggestions = [];
        if (pendingTasks > 5) {
          suggestions.push({
            type: 'productivity',
            title: 'High Pending Tasks',
            message: 'You have several pending tasks. Consider breaking them into smaller subtasks.',
            action: 'Optimize Tasks',
            priority: 'high',
            icon: '⚡'
          });
        }
        if (totalExpenses > 1500) {
          suggestions.push({
            type: 'budget',
            title: 'Budget Alert',
            message: 'Expenses are approaching your monthly limit. Review spending patterns.',
            action: 'View Budget',
            priority: 'medium',
            icon: '💰'
          });
        }
        if (completionRate > 80) {
          suggestions.push({
            type: 'achievement',
            title: 'Great Progress!',
            message: 'You\'re crushing your goals! Consider setting more challenging targets.',
            action: 'Set New Goals',
            priority: 'low',
            icon: '🎯'
          });
        }

        setStats({
          totalTasks,
          completedTasks,
          pendingTasks,
          totalExpenses,
          weeklyProgress,
          monthlyBudget: 2000,
          spentThisMonth: totalExpenses,
          avgTaskCompletionTime: Math.round(Math.random() * 48) + 12,
          productivityScore
        });

        setWeeklyData(weeklyChartData);
        setSmartSuggestions(suggestions);

        // Enhanced activity tracking
        const activity = [];
        tasks.slice(0, 3).forEach(task => {
          activity.push({
            id: `task-${task.id}`,
            type: 'task',
            title: task.title,
            message: `Task "${task.title}" ${task.status === 'completed' ? 'was completed' : 'is pending'}`,
            timestamp: task.created_at,
            status: task.status,
            icon: task.status === 'completed' ? '✅' : '⏳',
            priority: task.priority || 'medium'
          });
        });

        expenses.slice(0, 3).forEach(expense => {
          activity.push({
            id: `expense-${expense.id}`,
            type: 'expense',
            title: expense.description,
            message: `${expense.description} - $${parseFloat(expense.amount).toFixed(2)}`,
            timestamp: expense.created_at,
            status: 'expense',
            icon: '💰',
            amount: expense.amount
          });
        });

        activity.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setRecentActivity(activity.slice(0, 6));

      } catch (error) {
        console.error('Dashboard fetch error:', error);
        setError('Failed to load dashboard data');
        setStats({
          totalTasks: 0,
          completedTasks: 0,
          pendingTasks: 0,
          totalExpenses: 0,
          weeklyProgress: 0,
          monthlyBudget: 2000,
          spentThisMonth: 0,
          avgTaskCompletionTime: 0,
          productivityScore: 0
        });
        setRecentActivity([]);
        setSmartSuggestions([]);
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

  // Listen for chat opening event
  useEffect(() => {
    const handleOpenChat = () => {
      setIsChatOpen(true);
    };

    window.addEventListener('openChat', handleOpenChat);
    return () => window.removeEventListener('openChat', handleOpenChat);
  }, []);

  // Add keyboard shortcuts for chat
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl/Cmd + K to open chat
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsChatOpen(true);
      }
      // Escape to close chat
      if (e.key === 'Escape' && isChatOpen) {
        setIsChatOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isChatOpen]);

  const handleCloseChat = () => {
    setIsChatOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 mx-auto mb-6 relative">
            <div className="w-16 h-16 border-4 border-blue-200 rounded-full"></div>
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
          </div>
          <div className="text-gray-700 text-lg font-medium">Loading BroBoard...</div>
          <div className="text-gray-500 text-sm mt-2">Preparing your workspace</div>
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md mx-auto px-6"
        >
          <div className="text-8xl mb-8">🔐</div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Access Required</h2>
          <p className="text-gray-600 mb-8 text-lg">Please sign in to access your personalized dashboard</p>
          <motion.a
            href="/login"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-semibold rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Sign In to Continue
          </motion.a>
        </motion.div>
      </div>
    );
  }

  const StatCard = ({ title, value, description, color, trend, delay, icon, onClick }) => (
    <motion.div
      className="bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 p-8 hover:shadow-2xl hover:bg-white/20 transition-all duration-300 cursor-pointer group"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: delay }}
      whileHover={{ y: -8, scale: 1.02 }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-blue-200/80 uppercase tracking-wide">{title}</p>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color} group-hover:scale-110 transition-transform duration-200`}>
              <span className="text-lg">{icon}</span>
            </div>
          </div>
          <p className="text-3xl font-bold text-white mb-2">
            {dataLoading ? (
              <div className="w-20 h-8 bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg animate-pulse"></div>
            ) : (
              typeof value === 'number' && title.includes('Expenses') ? `$${value.toFixed(2)}` : value
            )}
          </p>
          <div className="flex items-center justify-between">
            <p className="text-sm text-blue-200/70">{description}</p>
            {trend && (
              <div className={`flex items-center text-xs font-semibold px-2 py-1 rounded-full ${
                trend > 0 ? 'text-green-700 bg-green-100' : 'text-red-700 bg-red-100'
              }`}>
                <span className="mr-1">{trend > 0 ? '↗' : '↘'}</span>
                {Math.abs(trend)}%
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );

  const WeeklyChart = () => (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-900">Weekly Progress</h3>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
          <span>Completed</span>
          <div className="w-3 h-3 bg-gray-300 rounded-full ml-4"></div>
          <span>Created</span>
        </div>
      </div>
      <div className="flex items-end justify-between space-x-2 h-40">
        {weeklyData.map((day, index) => (
          <div key={day.day} className="flex flex-col items-center flex-1">
            <div className="flex flex-col items-center space-y-1 mb-2 h-32 justify-end">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(day.completed / 5) * 100}%` }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="w-full bg-gradient-to-t from-blue-500 to-blue-400 rounded-t-lg min-h-[4px]"
              />
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(day.created / 5) * 60}%` }}
                transition={{ duration: 0.5, delay: index * 0.1 + 0.2 }}
                className="w-full bg-gray-300 rounded-t-lg min-h-[4px]"
              />
            </div>
            <span className="text-xs text-gray-600 font-medium">{day.day}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const SmartSuggestionCard = ({ suggestion, index }) => (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className={`p-4 rounded-xl border-l-4 ${
        suggestion.priority === 'high' ? 'bg-red-50/80 border-red-500' :
        suggestion.priority === 'medium' ? 'bg-yellow-50/80 border-yellow-500' :
        'bg-green-50/80 border-green-500'
      } hover:shadow-md transition-all duration-200 cursor-pointer group`}
    >
      <div className="flex items-start space-x-3">
        <div className="text-2xl group-hover:scale-110 transition-transform duration-200">
          {suggestion.icon}
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 mb-1">{suggestion.title}</h4>
          <p className="text-sm text-gray-600 mb-3">{suggestion.message}</p>
          <button className={`text-xs font-semibold px-3 py-1 rounded-full transition-colors ${
            suggestion.priority === 'high' ? 'bg-red-100 text-red-700 hover:bg-red-200' :
            suggestion.priority === 'medium' ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' :
            'bg-green-100 text-green-700 hover:bg-green-200'
          }`}>
            {suggestion.action}
          </button>
        </div>
      </div>
    </motion.div>
  );

  const AdvancedStatCard = ({ title, value, target, unit = '', color, icon }) => {
    const percentage = target ? Math.min((value / target) * 100, 100) : 0;

    return (
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 hover:shadow-xl transition-all duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center`}>
            <span className="text-xl">{icon}</span>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">{value}{unit}</p>
            {target && <p className="text-sm text-gray-500">of {target}{unit}</p>}
          </div>
        </div>
        <h3 className="font-semibold text-gray-900 mb-3">{title}</h3>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 1, delay: 0.2 }}
            className={`h-2 rounded-full ${color.replace('bg-', 'bg-gradient-to-r from-').replace('-100', '-400 to-').replace('-100', '-600')}`}
          />
        </div>
        <p className="text-sm text-gray-600 mt-2">{percentage.toFixed(0)}% of target</p>
      </div>
    );
  };

  const QuickActionButton = ({ href, icon, label, description, color, badge }) => (
    <motion.a
      href={href}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="group block p-5 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 hover:border-gray-300/60 hover:shadow-xl transition-all duration-300 relative overflow-hidden"
    >
      <div className="flex items-center space-x-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-200 ${color}`}>
          <span className="text-xl">{icon}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <p className="text-sm font-bold text-gray-900">{label}</p>
            {badge && (
              <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded-full">
                {badge}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">{description}</p>
        </div>
        <div className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-1 transition-all duration-200">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-50/0 to-blue-50/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </motion.a>
  );

  const ActivityItem = ({ activity, index }) => (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="flex items-center space-x-4 py-4 px-3 hover:bg-gray-50/80 rounded-xl transition-all duration-200 group cursor-pointer"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-200 ${
        activity.type === 'task' ? 'bg-blue-100' : 'bg-purple-100'
      }`}>
        <span className="text-lg">{activity.icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center space-x-2">
          <p className="text-sm font-semibold text-gray-900 truncate">{activity.title}</p>
          {activity.priority && (
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
              activity.priority === 'high' ? 'bg-red-100 text-red-700' :
              activity.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
              'bg-green-100 text-green-700'
            }`}>
              {activity.priority}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          {new Date(activity.timestamp).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      </div>
      <div className="flex items-center space-x-2">
        {activity.amount && (
          <span className="text-sm font-bold text-gray-900">${parseFloat(activity.amount).toFixed(2)}</span>
        )}
        <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
          activity.status === 'completed' ? 'bg-green-500' :
          activity.status === 'expense' ? 'bg-purple-500' :
          activity.status === 'pending' ? 'bg-orange-500' : 'bg-gray-400'
        }`} />
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 -z-10">
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-blue-400/10 to-purple-400/10 rounded-full filter blur-3xl"
          animate={{
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-purple-400/10 to-pink-400/10 rounded-full filter blur-3xl"
          animate={{
            x: [0, -100, 0],
            y: [0, 50, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </div>
      
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Enhanced Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-5xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                Good {timeOfDay}, {user?.name}! 👋
              </h1>
              <p className="text-blue-200/80 mt-2 text-xl">Here's your AI-powered productivity overview</p>
              {/* Productivity Score */}
              <div className="flex items-center space-x-3 mt-3">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-semibold text-green-700">Productivity Score: {stats.productivityScore}/100</span>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                  stats.productivityScore >= 80 ? 'bg-green-100 text-green-800' :
                  stats.productivityScore >= 60 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {stats.productivityScore >= 80 ? '🔥 Excellent' :
                   stats.productivityScore >= 60 ? '👍 Good' : '📈 Needs Focus'}
                </div>
              </div>
            </div>
            {user?.group_code && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-2xl border border-gray-200/50 shadow-lg"
              >
                <span className="text-sm text-gray-500 font-medium">Group: </span>
                <span className="text-sm font-bold text-gray-900">{user.group_code}</span>
                <div className="text-xs text-gray-400 mt-1">{stats.totalTasks} active members</div>
              </motion.div>
            )}
          </div>
        </motion.div>

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-2xl p-6 mb-8 shadow-lg"
          >
            <div className="flex items-center">
              <div className="w-6 h-6 text-red-500 mr-4 text-xl">⚠️</div>
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          </motion.div>
        )}

        {/* Enhanced Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Tasks"
            value={stats.totalTasks}
            description="All assigned tasks"
            color="bg-blue-100"
            trend={12}
            delay={0}
            icon="📋"
            onClick={() => window.location.href = '/all-tasks'}
          />
          <StatCard
            title="Completed"
            value={stats.completedTasks}
            description="Tasks finished"
            color="bg-green-100"
            trend={8}
            delay={0.1}
            icon="✅"
            onClick={() => window.location.href = '/all-tasks?filter=completed'}
          />
          <StatCard
            title="Efficiency"
            value={`${stats.weeklyProgress.toFixed(0)}%`}
            description="This week's progress"
            color="bg-purple-100"
            trend={5}
            delay={0.2}
            icon="⚡"
            onClick={() => window.location.href = '/analytics'}
          />
          <StatCard
            title="Budget Used"
            value={`$${stats.totalExpenses.toFixed(0)}`}
            description={`of $${stats.monthlyBudget}`}
            color="bg-orange-100"
            trend={-3}
            delay={0.3}
            icon="💰"
            onClick={() => window.location.href = '/expenses'}
          />
        </div>

        {/* Advanced Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <AdvancedStatCard
            title="Monthly Budget"
            value={stats.spentThisMonth}
            target={stats.monthlyBudget}
            unit="$"
            color="bg-purple-100"
            icon="📊"
          />
          <AdvancedStatCard
            title="Weekly Goals"
            value={stats.completedTasks}
            target={stats.totalTasks}
            color="bg-green-100"
            icon="🎯"
          />
          <AdvancedStatCard
            title="Task Completion Rate"
            value={stats.weeklyProgress.toFixed(0)}
            target={100}
            unit="%"
            color="bg-blue-100"
            icon="📈"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-4">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Quick Actions</h3>
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm">⚡</span>
                </div>
              </div>
              <div className="space-y-4">
                <QuickActionButton
                  href="/create-task"
                  icon="📝"
                  label="Create Task"
                  description="Add a new task with AI suggestions"
                  color="bg-blue-100"
                  badge="Smart"
                />
                <QuickActionButton
                  href="/expenses"
                  icon="💳"
                  label="Add Expense"
                  description="Record and categorize expenses"
                  color="bg-purple-100"
                />
                <QuickActionButton
                  href="/ai-insights"
                  icon="🤖"
                  label="AI Insights"
                  description="Get personalized recommendations"
                  color="bg-green-100"
                  badge="New"
                />
                <QuickActionButton
                  href="/analytics"
                  icon="📊"
                  label="Advanced Analytics"
                  description="Deep dive into your productivity"
                  color="bg-orange-100"
                />
              </div>
            </div>
          </div>

          {/* Weekly Progress Chart */}
          <div className="lg:col-span-4">
            <WeeklyChart />
          </div>

          {/* Smart Suggestions */}
          <div className="lg:col-span-4">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Smart Suggestions</h3>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-gray-500 font-medium">AI Powered</span>
                </div>
              </div>

              <div className="space-y-4">
                {dataLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="animate-pulse">
                        <div className="h-16 bg-gray-200 rounded-xl"></div>
                      </div>
                    ))}
                  </div>
                ) : smartSuggestions.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-3">🎉</div>
                    <p className="text-sm text-gray-500 font-medium">All caught up!</p>
                    <p className="text-xs text-gray-400 mt-1">No immediate suggestions right now</p>
                  </div>
                ) : (
                  smartSuggestions.map((suggestion, index) => (
                    <SmartSuggestionCard key={index} suggestion={suggestion} index={index} />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity with Enhanced Design */}
        <div className="mt-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Recent Activity</h3>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-gray-500 font-medium">Live Updates</span>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center space-x-1"
                  onClick={() => window.location.reload()}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>Refresh</span>
                </motion.button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <AnimatePresence>
                {dataLoading ? (
                  <div className="lg:col-span-2 py-12 text-center">
                    <div className="w-8 h-8 mx-auto border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                    <p className="text-sm text-gray-500 font-medium">Loading recent activity...</p>
                  </div>
                ) : recentActivity.length === 0 ? (
                  <div className="lg:col-span-2 py-12 text-center">
                    <div className="text-6xl mb-4">🚀</div>
                    <p className="text-lg font-semibold text-gray-700 mb-2">Ready to get started?</p>
                    <p className="text-sm text-gray-500">Complete tasks and add expenses to see updates here</p>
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
      {/* AI Chatbot */}
      <AIChatBot />

      {/* Chat System */}
      <ChatSystem
        isOpen={isChatOpen}
        onClose={handleCloseChat}
      />
    </div>
  );
};

export default Dashboard;