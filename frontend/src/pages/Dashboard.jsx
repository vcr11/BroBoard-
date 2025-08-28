import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskAPI } from '../api/api';

function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await taskAPI.getMyTasks();
      setTasks(response.data.tasks || []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setError('Failed to fetch tasks');
    } finally {
      setLoading(false);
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
            Welcome back, {user.name}!
          </h1>
          <p className="text-gray-400">Group: {user.groupCode}</p>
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

          <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-white mb-4">My Tasks</h3>
            {tasks.length === 0 ? (
              <p className="text-gray-400">No tasks assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {tasks.slice(0, 3).map((task, index) => (
                  <div key={index} className="bg-gray-700 p-3 rounded">
                    <p className="text-white font-medium">{task.title}</p>
                    <p className="text-gray-400 text-sm">{task.description}</p>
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
                <span className="text-green-400">0</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Tasks Pending:</span>
                <span className="text-yellow-400">{tasks.length}</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Group Members:</span>
                <span className="text-blue-400">-</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;