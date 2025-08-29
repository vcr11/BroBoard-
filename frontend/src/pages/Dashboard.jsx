
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import TaskCard from '../components/TaskCard';
import DashboardWidget from '../components/DashboardWidget';
import AIDashboard from '../components/AIDashboard';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    totalTasks: 0,
    inProgress: 0,
    completed: 0,
    pending: 0,
    completionRate: 0
  });
  const [loading, setLoading] = useState(true);
  const [greetingTime, setGreetingTime] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        await Promise.all([fetchUserData(), fetchTasks()]);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setLoading(false);
      }
    };

    fetchData();
    updateGreeting();
    
    const interval = setInterval(updateGreeting, 60000);
    return () => clearInterval(interval);
  }, []);

  const updateGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) setGreetingTime('morning');
    else if (hour < 17) setGreetingTime('afternoon');
    else setGreetingTime('evening');
  };

  const fetchUserData = async () => {
    try {
      const response = await fetch('/api/auth/profile', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
      });
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const fetchTasks = async () => {
    try {
      const response = await fetch('/api/tasks', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
      });
      if (response.ok) {
        const tasksData = await response.json();
        setTasks(tasksData.slice(0, 5));
        
        const totalTasks = tasksData.length;
        const completed = tasksData.filter(task => task.status === 'completed').length;
        const inProgress = tasksData.filter(task => task.status === 'in_progress').length;
        const pending = tasksData.filter(task => task.status === 'pending').length;
        
        setStats({
          totalTasks,
          inProgress,
          completed,
          pending,
          completionRate: totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0
        });
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const getGreetingMessage = () => {
    const greetings = {
      morning: ['Good morning', 'Rise and shine', 'Morning'],
      afternoon: ['Good afternoon', 'Hope your day is going well', 'Afternoon'],
      evening: ['Good evening', 'Hope you had a great day', 'Evening']
    };
    const messages = greetings[greetingTime] || greetings.morning;
    return messages[Math.floor(Math.random() * messages.length)];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
        >
          <div className="w-16 h-16 mx-auto mb-4 relative">
            <div className="absolute inset-0 rounded-full border-4 border-blue-200"></div>
            <motion.div 
              className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
          </div>
          <p className="text-gray-600 font-medium">Loading your workspace...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Hero Header Section */}
      <motion.div 
        className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-blue-700"
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <motion.div 
            className="text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              {getGreetingMessage()}, <span className="text-blue-200">{user?.name?.split(' ')[0] || 'there'}!</span>
            </h1>
            <p className="text-xl text-blue-100 mb-8">
              Your productivity dashboard is ready. Let's make today amazing! ✨
            </p>
            
            {/* Completion Rate Circle */}
            <motion.div 
              className="inline-flex items-center justify-center"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <div className="relative w-24 h-24">
                <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="white"
                    strokeWidth="8"
                    fill="transparent"
                    strokeLinecap="round"
                    initial={{ strokeDasharray: 0, strokeDashoffset: 0 }}
                    animate={{ 
                      strokeDasharray: 251.2,
                      strokeDashoffset: 251.2 - (stats.completionRate / 100) * 251.2
                    }}
                    transition={{ duration: 1, delay: 0.6 }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-bold text-white">{stats.completionRate}%</span>
                </div>
              </div>
            </motion.div>
            <p className="text-blue-100 mt-2 font-medium">Completion Rate</p>
          </motion.div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { 
              title: 'Total Tasks', 
              value: stats.totalTasks, 
              color: 'from-blue-500 to-blue-600',
              icon: '📋',
              subtitle: 'Active assignments'
            },
            { 
              title: 'In Progress', 
              value: stats.inProgress, 
              color: 'from-orange-500 to-orange-600',
              icon: '⚡',
              subtitle: 'Currently working on'
            },
            { 
              title: 'Completed', 
              value: stats.completed, 
              color: 'from-green-500 to-green-600',
              icon: '✅',
              subtitle: `${stats.completionRate}% completion rate`
            },
            { 
              title: 'Pending', 
              value: stats.pending, 
              color: 'from-purple-500 to-purple-600',
              icon: '⏳',
              subtitle: 'Awaiting action'
            }
          ].map((stat, index) => (
            <motion.div
              key={stat.title}
              className="relative group"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
            >
              <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden group-hover:shadow-xl transition-all duration-300">
                <div className={`h-2 bg-gradient-to-r ${stat.color}`} />
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-3xl">{stat.icon}</div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-gray-800">{stat.value}</div>
                      <div className="text-sm font-medium text-gray-500">{stat.title}</div>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">{stat.subtitle}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <motion.div 
            className="lg:col-span-1"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <span>🚀</span>
                  Quick Actions
                </h2>
              </div>
              <div className="p-6 space-y-3">
                {[
                  { to: '/create-task', label: 'Create Task', icon: '➕', color: 'green' },
                  { to: '/availability', label: 'Set Availability', icon: '📅', color: 'blue' },
                  { to: '/all-tasks', label: 'View All Tasks', icon: '📋', color: 'purple' },
                  { to: '/group-members', label: 'View Group', icon: '👥', color: 'orange' }
                ].map((action, index) => (
                  <motion.div
                    key={action.to}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                  >
                    <Link
                      to={action.to}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 border-gray-100 hover:border-${action.color}-200 hover:bg-${action.color}-50 transition-all duration-300 group`}
                    >
                      <div className={`w-10 h-10 rounded-xl bg-${action.color}-100 flex items-center justify-center text-lg group-hover:scale-110 transition-transform duration-300`}>
                        {action.icon}
                      </div>
                      <span className="font-medium text-gray-700 group-hover:text-gray-800">
                        {action.label}
                      </span>
                      <div className="ml-auto text-gray-400 group-hover:text-gray-600 transition-colors duration-300">
                        →
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Recent Tasks */}
          <motion.div 
            className="lg:col-span-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <span>📝</span>
                    My Recent Tasks
                  </h2>
                  <Link 
                    to="/all-tasks" 
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-1 hover:gap-2 transition-all duration-300"
                  >
                    View all
                    <span>→</span>
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <AnimatePresence mode="wait">
                  {tasks.length > 0 ? (
                    <div className="space-y-4">
                      {tasks.map((task, index) => (
                        <motion.div
                          key={task.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: index * 0.1 }}
                        >
                          <TaskCard task={task} onUpdate={fetchTasks} />
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <motion.div 
                      className="text-center py-12"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5 }}
                    >
                      <div className="text-6xl mb-4">🎯</div>
                      <h3 className="text-lg font-semibold text-gray-700 mb-2">No tasks yet!</h3>
                      <p className="text-gray-500 mb-6">Create your first task to get started.</p>
                      <Link
                        to="/create-task"
                        className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                      >
                        <span>➕</span>
                        Create Task
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>

        {/* AI Dashboard */}
        <motion.div 
          className="mt-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <AIDashboard />
        </motion.div>
      </div>
    </div>
  );
}

export default Dashboard;
