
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
  const [animationPhase, setAnimationPhase] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimationPhase(1), 500);
    const timer2 = setTimeout(() => setAnimationPhase(2), 1000);
    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
    };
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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="relative">
            <div className="w-16 h-16 mx-auto mb-4 relative">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 animate-spin opacity-75"></div>
              <div className="absolute inset-2 rounded-full bg-slate-900"></div>
            </div>
            <div className="text-white text-xl font-semibold">Loading BroBoard...</div>
            <div className="text-gray-400 text-sm mt-2">Preparing your workspace</div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20">
            <div className="text-6xl mb-6">🔐</div>
            <div className="text-white text-2xl font-bold mb-4">Authentication Required</div>
            <div className="text-gray-300 mb-6">Please sign in to access your dashboard</div>
            <motion.a 
              href="/login" 
              className="inline-block px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl font-semibold shadow-2xl hover:shadow-purple-500/25 transition-all duration-300"
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
            >
              Sign In to Continue
            </motion.a>
          </div>
        </motion.div>
      </div>
    );
  }

  const StatCard = ({ icon, label, value, color, delay }) => (
    <motion.div
      className="relative overflow-hidden"
      initial={{ opacity: 0, y: 50, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        duration: 0.7, 
        delay: delay,
        type: "spring",
        stiffness: 100,
        damping: 15
      }}
      whileHover={{ 
        scale: 1.05, 
        y: -8,
        transition: { duration: 0.3 }
      }}
    >
      <div className={`bg-gradient-to-br ${color} rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl`}>
        {/* Animated background pattern */}
        <div className="absolute inset-0 opacity-10">
          <motion.div
            className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent"
            animate={{ 
              background: [
                'linear-gradient(45deg, rgba(255,255,255,0.1) 0%, transparent 50%)',
                'linear-gradient(225deg, rgba(255,255,255,0.1) 0%, transparent 50%)',
                'linear-gradient(45deg, rgba(255,255,255,0.1) 0%, transparent 50%)'
              ]
            }}
            transition={{ duration: 4, repeat: Infinity }}
          />
        </div>
        
        <div className="relative z-10">
          <motion.div 
            className="text-4xl mb-4"
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            {icon}
          </motion.div>
          <div className="text-sm font-medium opacity-90 mb-2">{label}</div>
          <motion.div 
            className="text-4xl font-black"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: delay + 0.5, type: "spring", stiffness: 200 }}
          >
            {dataLoading ? (
              <motion.div
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                ...
              </motion.div>
            ) : (
              <motion.span
                key={value}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                {typeof value === 'number' && label.includes('Expense') ? `$${value.toFixed(2)}` : value}
              </motion.span>
            )}
          </motion.div>
        </div>

        {/* Subtle animated border */}
        <motion.div
          className="absolute inset-0 rounded-3xl border-2 border-white/20"
          animate={{ 
            borderColor: ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.4)', 'rgba(255,255,255,0.2)']
          }}
          transition={{ duration: 3, repeat: Infinity }}
        />
      </div>
    </motion.div>
  );

  const QuickActionCard = ({ icon, label, href, color, delay }) => (
    <motion.a
      href={href}
      className="block"
      initial={{ opacity: 0, x: -50 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: delay, duration: 0.6 }}
      whileHover={{ 
        scale: 1.03, 
        y: -5,
        transition: { duration: 0.2 }
      }}
      whileTap={{ scale: 0.97 }}
    >
      <div className={`bg-gradient-to-br ${color} rounded-2xl p-6 text-white relative overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300`}>
        <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
        <div className="relative z-10 flex items-center space-x-4">
          <motion.div 
            className="text-3xl"
            whileHover={{ rotate: 360 }}
            transition={{ duration: 0.6 }}
          >
            {icon}
          </motion.div>
          <div className="font-bold text-lg">{label}</div>
        </div>
      </div>
    </motion.a>
  );

  const ActivityItem = ({ activity, index }) => (
    <motion.div
      initial={{ opacity: 0, x: -100 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 + 1.5, duration: 0.5 }}
      className="group"
    >
      <div className="flex items-center p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300">
        <motion.div 
          className="text-2xl mr-4"
          whileHover={{ scale: 1.2, rotate: 10 }}
          transition={{ duration: 0.2 }}
        >
          {activity.icon}
        </motion.div>
        <div className="flex-1">
          <div className="text-white font-medium">{activity.message}</div>
          <div className="text-gray-400 text-sm">
            {new Date(activity.timestamp).toLocaleDateString('en-US', { 
              month: 'short', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
        </div>
        <motion.div
          className={`w-3 h-3 rounded-full ${
            activity.status === 'completed' ? 'bg-emerald-400' :
            activity.status === 'expense' ? 'bg-blue-400' :
            activity.status === 'pending' ? 'bg-amber-400' : 'bg-gray-400'
          }`}
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [1, 0.7, 1]
          }}
          transition={{ 
            duration: 2, 
            repeat: Infinity,
            delay: index * 0.2
          }}
        />
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute -top-4 -left-4 w-72 h-72 bg-gradient-to-br from-blue-500/20 to-purple-600/20 rounded-full blur-3xl"
          animate={{ 
            x: [0, 100, 0],
            y: [0, -50, 0],
            scale: [1, 1.2, 1]
          }}
          transition={{ duration: 20, repeat: Infinity }}
        />
        <motion.div
          className="absolute top-1/4 -right-4 w-96 h-96 bg-gradient-to-br from-purple-500/20 to-pink-600/20 rounded-full blur-3xl"
          animate={{ 
            x: [0, -150, 0],
            y: [0, 100, 0],
            scale: [1, 0.8, 1]
          }}
          transition={{ duration: 25, repeat: Infinity }}
        />
        <motion.div
          className="absolute -bottom-4 left-1/3 w-80 h-80 bg-gradient-to-br from-emerald-500/20 to-cyan-600/20 rounded-full blur-3xl"
          animate={{ 
            x: [0, 50, 0],
            y: [0, -80, 0],
            scale: [1, 1.1, 1]
          }}
          transition={{ duration: 18, repeat: Infinity }}
        />
      </div>

      <div className="relative z-10 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Professional Header */}
          <motion.div 
            className="text-center mb-12"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, type: "spring", stiffness: 100 }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, duration: 0.6, type: "spring" }}
            >
              <h1 className="text-6xl font-black mb-6">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent">
                  Welcome back, {user?.name}!
                </span>
                <motion.span
                  className="inline-block ml-4"
                  animate={{ rotate: [0, 20, 0] }}
                  transition={{ duration: 0.6, delay: 1 }}
                >
                  👋
                </motion.span>
              </h1>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
            >
              <p className="text-xl text-gray-300 mb-2">Here's what's happening in your workspace today</p>
              {user?.group_code && (
                <motion.div
                  className="inline-flex items-center px-6 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20"
                  whileHover={{ scale: 1.05 }}
                >
                  <span className="text-gray-300">Group:</span>
                  <span className="ml-2 font-bold text-blue-400">{user.group_code}</span>
                </motion.div>
              )}
            </motion.div>
          </motion.div>

          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-red-500/20 backdrop-blur-md border border-red-500/30 text-red-300 p-6 rounded-2xl mb-8 shadow-2xl"
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">⚠️</span>
                {error}
              </div>
            </motion.div>
          )}

          {/* Premium Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <StatCard
              icon="📋"
              label="Total Tasks"
              value={stats.totalTasks}
              color="from-blue-500 to-blue-700"
              delay={0.2}
            />
            <StatCard
              icon="✅"
              label="Completed"
              value={stats.completedTasks}
              color="from-emerald-500 to-emerald-700"
              delay={0.4}
            />
            <StatCard
              icon="⏳"
              label="Pending"
              value={stats.pendingTasks}
              color="from-amber-500 to-orange-600"
              delay={0.6}
            />
            <StatCard
              icon="💰"
              label="Total Expenses"
              value={stats.totalExpenses}
              color="from-purple-500 to-pink-600"
              delay={0.8}
            />
          </div>

          {/* Premium Quick Actions */}
          <motion.div 
            className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 mb-12 shadow-2xl border border-white/20"
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
          >
            <motion.h2 
              className="text-3xl font-bold text-white mb-8 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
            >
              ⚡ Quick Actions
            </motion.h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <QuickActionCard
                icon="📝"
                label="Create Task"
                href="/create-task"
                color="from-blue-500 to-cyan-600"
                delay={1.6}
              />
              <QuickActionCard
                icon="💸"
                label="Add Expense"
                href="/expenses"
                color="from-emerald-500 to-teal-600"
                delay={1.8}
              />
              <QuickActionCard
                icon="📊"
                label="View Analytics"
                href="/analytics"
                color="from-purple-500 to-indigo-600"
                delay={2.0}
              />
            </div>
          </motion.div>

          {/* Premium Recent Activity */}
          <motion.div 
            className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20"
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.4, duration: 0.8 }}
          >
            <div className="flex items-center justify-between mb-8">
              <motion.h2 
                className="text-3xl font-bold text-white"
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.7 }}
              >
                📈 Recent Activity
              </motion.h2>
              
              <motion.div
                className="px-4 py-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-full border border-white/20"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.9 }}
              >
                <span className="text-gray-300 text-sm">Live Updates</span>
                <motion.div
                  className="inline-block w-2 h-2 bg-emerald-400 rounded-full ml-2"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              </motion.div>
            </div>

            <div className="space-y-4">
              <AnimatePresence>
                {dataLoading ? (
                  <motion.div 
                    className="text-center py-12"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <div className="inline-flex items-center space-x-2">
                      <motion.div
                        className="w-3 h-3 bg-blue-400 rounded-full"
                        animate={{ scale: [1, 1.5, 1] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: 0 }}
                      />
                      <motion.div
                        className="w-3 h-3 bg-purple-400 rounded-full"
                        animate={{ scale: [1, 1.5, 1] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: 0.2 }}
                      />
                      <motion.div
                        className="w-3 h-3 bg-emerald-400 rounded-full"
                        animate={{ scale: [1, 1.5, 1] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: 0.4 }}
                      />
                    </div>
                    <div className="text-gray-400 mt-4">Loading your activity...</div>
                  </motion.div>
                ) : recentActivity.length === 0 ? (
                  <motion.div 
                    className="text-center py-12"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6 }}
                  >
                    <div className="text-6xl mb-4">🌟</div>
                    <div className="text-gray-300 text-lg">Your activity feed is ready!</div>
                    <div className="text-gray-400 text-sm mt-2">Complete tasks and add expenses to see updates here</div>
                  </motion.div>
                ) : (
                  recentActivity.map((activity, index) => (
                    <ActivityItem key={activity.id} activity={activity} index={index} />
                  ))
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Floating Action Button */}
          <motion.div
            className="fixed bottom-8 right-8 z-50"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 2.5, type: "spring", stiffness: 200 }}
          >
            <motion.button
              className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full shadow-2xl flex items-center justify-center text-white text-2xl"
              whileHover={{ 
                scale: 1.1, 
                boxShadow: "0 20px 40px rgba(139, 92, 246, 0.4)" 
              }}
              whileTap={{ scale: 0.9 }}
              animate={{ 
                y: [0, -10, 0],
              }}
              transition={{ 
                y: { duration: 3, repeat: Infinity },
                hover: { duration: 0.2 }
              }}
            >
              ✨
            </motion.button>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
