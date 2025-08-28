
import React, { useEffect, useState } from 'react';
import { taskAPI } from '../api/api';
import TaskCard from '../components/TaskCard';

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await taskAPI.getMy();
      setTasks(response.data || []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setError('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Welcome to BroBoard{user?.name ? `, ${user.name}` : ''}! 
          </h1>
          <p className="text-gray-400">
            Manage your tasks and coordinate with your group members.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-xl font-semibold mb-2">Quick Actions</h3>
            <div className="space-y-2">
              <button 
                onClick={() => window.location.href = '/create-task'}
                className="block w-full text-left text-blue-400 hover:text-blue-300"
              >
                → Create New Task
              </button>
              <button 
                onClick={() => window.location.href = '/availability'}
                className="block w-full text-left text-green-400 hover:text-green-300"
              >
                → Update Availability
              </button>
              <button 
                onClick={() => window.location.href = '/group-members'}
                className="block w-full text-left text-purple-400 hover:text-purple-300"
              >
                → View Group Members
              </button>
            </div>
          </div>

          <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-xl font-semibold mb-2">Your Stats</h3>
            <div className="space-y-2">
              <p className="text-gray-300">
                Total Tasks: <span className="text-white font-semibold">{tasks.length}</span>
              </p>
              <p className="text-gray-300">
                Completed: <span className="text-green-400 font-semibold">
                  {tasks.filter(task => task.completed).length}
                </span>
              </p>
              <p className="text-gray-300">
                Pending: <span className="text-yellow-400 font-semibold">
                  {tasks.filter(task => !task.completed).length}
                </span>
              </p>
            </div>
          </div>

          <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-xl font-semibold mb-2">Group Info</h3>
            <div className="space-y-2">
              <p className="text-gray-300">
                Group Code: <span className="text-white font-semibold">{user?.groupCode || 'Not joined'}</span>
              </p>
              <p className="text-gray-300">
                Status: <span className="text-green-400 font-semibold">Active</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Your Tasks</h2>
            <button
              onClick={fetchTasks}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-white"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-gray-400">Loading tasks...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400 mb-4">No tasks found.</p>
              <button 
                onClick={() => window.location.href = '/create-task'}
                className="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg text-white font-semibold"
              >
                Create Your First Task
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tasks.map((task) => (
                <TaskCard key={task.id || task._id} task={task} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
