import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskAPI, authAPI } from '../api/api';
import TaskCard from '../components/TaskCard';

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(null);

  useEffect(() => {
    fetchUserData();
    fetchTasks();
  }, []);

  const fetchUserData = async () => {
    try {
      // First try to get user from localStorage
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      } else {
        // If not in localStorage, fetch from API
        const response = await authAPI.getMe();
        setUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
    } catch (error) {
      console.error('❌ Error fetching user data:', error);
      setError('Failed to fetch user data');
    }
  };

  const fetchTasks = async () => {
    try {
      console.log('📋 Fetching user tasks...');
      const response = await taskAPI.getMyTasks();
      console.log('✅ Tasks fetched:', response.data);
      const userTasks = response.data.tasks || [];
      console.log('📊 Number of tasks:', userTasks.length);
      setTasks(userTasks);
    } catch (error) {
      console.error('❌ Error fetching tasks:', error);
      setError('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    setUpdatingStatus(taskId);
    try {
      await taskAPI.updateTaskStatus(taskId, newStatus);
      // Refresh tasks after status update
      await fetchTasks();
      setError('');
    } catch (error) {
      console.error('❌ Error updating task status:', error);
      setError('Failed to update task status');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'text-green-400 bg-green-900/30';
      case 'in_progress':
        return 'text-yellow-400 bg-yellow-900/30';
      case 'pending':
        return 'text-gray-400 bg-gray-700/30';
      default:
        return 'text-gray-400 bg-gray-700/30';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  const completedTasks = tasks.filter(task => task.status === 'completed').length;
  const inProgressTasks = tasks.filter(task => task.status === 'in_progress').length;
  const pendingTasks = tasks.filter(task => task.status === 'pending' || !task.status).length;
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                Welcome back, <span className="text-green-400">{user?.name || 'User'}</span>!
              </h1>
              <p className="text-gray-400 flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                Group: <span className="text-white font-medium">{user?.groupCode || user?.group_code || 'N/A'}</span>
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-green-400">{completionRate}%</div>
              <div className="text-sm text-gray-400">Completion Rate</div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg mb-6 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5">⚠️</div>
              {error}
            </div>
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-green-600/20 to-green-500/20 border border-green-500/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-green-400">{completedTasks}</div>
                <div className="text-sm text-gray-300">Completed</div>
              </div>
              <div className="text-green-400 text-3xl">✅</div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-yellow-600/20 to-yellow-500/20 border border-yellow-500/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-yellow-400">{inProgressTasks}</div>
                <div className="text-sm text-gray-300">In Progress</div>
              </div>
              <div className="text-yellow-400 text-3xl">⏳</div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-gray-600/20 to-gray-500/20 border border-gray-500/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-gray-400">{pendingTasks}</div>
                <div className="text-sm text-gray-300">Pending</div>
              </div>
              <div className="text-gray-400 text-3xl">📋</div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-blue-600/20 to-blue-500/20 border border-blue-500/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-blue-400">{tasks.length}</div>
                <div className="text-sm text-gray-300">Total Tasks</div>
              </div>
              <div className="text-blue-400 text-3xl">📊</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
            <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
              <span className="text-2xl">🚀</span>
              Quick Actions
            </h3>
            <div className="space-y-4">
              <button
                onClick={() => navigate('/create-task')}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">➕</span>
                Create Task
              </button>
              <button
                onClick={() => navigate('/availability')}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">📅</span>
                Set Availability
              </button>
              <button
                onClick={() => navigate('/all-tasks')}
                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">📋</span>
                View All Tasks
              </button>
              <button
                onClick={() => navigate('/group-members')}
                className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">👥</span>
                View Group
              </button>
            </div>
          </div>

          {/* My Tasks Section */}
          <div className="lg:col-span-2 bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <span className="text-3xl">📝</span>
                My Tasks
              </h2>
              {tasks.length > 0 && (
                <div className="text-sm text-gray-400">
                  {tasks.length} task{tasks.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
            {tasks.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📋</div>
                <p className="text-gray-400 text-lg mb-4">No tasks assigned yet</p>
                <button
                  onClick={() => navigate('/create-task')}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  Create Your First Task
                </button>
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onStatusUpdate={updateTaskStatus}
                    isUpdating={updatingStatus}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-white mb-4">Statistics</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-gray-300">
                <span>Tasks Completed:</span>
                <span className="text-green-400">
                  {tasks.filter(task => task.status === 'completed').length}
                </span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Tasks In Progress:</span>
                <span className="text-yellow-400">
                  {tasks.filter(task => task.status === 'in_progress').length}
                </span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Tasks Pending:</span>
                <span className="text-gray-400">
                  {tasks.filter(task => task.status === 'pending' || !task.status).length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;