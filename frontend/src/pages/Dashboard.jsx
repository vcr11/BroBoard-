import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskAPI, authAPI } from '../api/api';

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

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome back, {user?.name || 'User'}!
          </h1>
          <p className="text-gray-400">Group: {user?.groupCode || user?.group_code || 'N/A'}</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-white mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/create-task')}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded transition duration-200"
              >
                Create Task
              </button>
              <button
                onClick={() => navigate('/availability')}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded transition duration-200"
              >
                Set Availability
              </button>
              <button
                onClick={() => navigate('/all-tasks')}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded transition duration-200"
              >
                View All Tasks
              </button>
              <button
                onClick={() => navigate('/group-members')}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded transition duration-200"
              >
                View Group
              </button>
            </div>
          </div>

          {/* My Tasks Section */}
          <div className="bg-gray-800 rounded-xl p-6 shadow-lg">
            <h2 className="text-2xl font-bold text-white mb-4">My Tasks</h2>
            {tasks.length === 0 ? (
              <p className="text-gray-400">No tasks assigned yet</p>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <div key={task.id} className="bg-gray-700 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-semibold text-white">{task.title}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                        {task.status?.replace('_', ' ').toUpperCase() || 'PENDING'}
                      </span>
                    </div>
                    <p className="text-gray-300 text-sm mb-3">{task.description}</p>

                    {/* Status Update Buttons */}
                    <div className="flex gap-2 flex-wrap">
                      {task.status !== 'pending' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, 'pending')}
                          disabled={updatingStatus === task.id}
                          className="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white text-xs rounded disabled:opacity-50"
                        >
                          Mark Pending
                        </button>
                      )}
                      {task.status !== 'in_progress' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, 'in_progress')}
                          disabled={updatingStatus === task.id}
                          className="px-3 py-1 bg-yellow-600 hover:bg-yellow-500 text-white text-xs rounded disabled:opacity-50"
                        >
                          Mark In Progress
                        </button>
                      )}
                      {task.status !== 'completed' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, 'completed')}
                          disabled={updatingStatus === task.id}
                          className="px-3 py-1 bg-green-600 hover:bg-green-500 text-white text-xs rounded disabled:opacity-50"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>

                    {updatingStatus === task.id && (
                      <p className="text-blue-400 text-xs mt-2">Updating status...</p>
                    )}
                  </div>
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