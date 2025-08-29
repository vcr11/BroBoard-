
import React, { useState, useEffect } from 'react';
import { recurringTaskAPI } from '../api/api';

function RecurringTasks() {
  const [recurringTasks, setRecurringTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    recurrenceType: 'weekly',
    recurrenceInterval: 1
  });

  useEffect(() => {
    fetchRecurringTasks();
  }, []);

  const fetchRecurringTasks = async () => {
    try {
      const response = await recurringTaskAPI.getRecurringTasks();
      setRecurringTasks(response.data.recurringTasks);
    } catch (error) {
      console.error('Failed to fetch recurring tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await recurringTaskAPI.createRecurringTask(formData);
      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        recurrenceType: 'weekly',
        recurrenceInterval: 1
      });
      setShowForm(false);
      fetchRecurringTasks();
    } catch (error) {
      console.error('Failed to create recurring task:', error);
    }
  };

  const toggleActive = async (taskId) => {
    try {
      await recurringTaskAPI.toggleRecurringTask(taskId);
      fetchRecurringTasks();
    } catch (error) {
      console.error('Failed to toggle recurring task:', error);
    }
  };

  const generateTasks = async (taskId) => {
    try {
      const response = await recurringTaskAPI.generateTasks(taskId);
      alert(`Generated ${response.data.generated} tasks!`);
    } catch (error) {
      console.error('Failed to generate tasks:', error);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-900/30';
      case 'medium': return 'text-yellow-400 bg-yellow-900/30';
      case 'low': return 'text-green-400 bg-green-900/30';
      default: return 'text-gray-400 bg-gray-700/30';
    }
  };

  const getRecurrenceText = (type, interval) => {
    const frequency = interval === 1 ? '' : `Every ${interval} `;
    switch (type) {
      case 'daily': return `${frequency}Day${interval === 1 ? '' : 's'}`;
      case 'weekly': return `${frequency}Week${interval === 1 ? '' : 's'}`;
      case 'monthly': return `${frequency}Month${interval === 1 ? '' : 's'}`;
      default: return type;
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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
              <span className="text-5xl">🔄</span>
              Recurring Tasks
            </h1>
            <p className="text-gray-400">Automate your household routine tasks</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-3 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center gap-2"
          >
            <span className="text-lg">➕</span>
            Add Recurring Task
          </button>
        </div>

        {/* Create Form */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 p-6 rounded-xl w-full max-w-md mx-4">
              <h3 className="text-xl font-semibold text-white mb-4">Create Recurring Task</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="w-full bg-gray-700 text-white px-3 py-2 rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full bg-gray-700 text-white px-3 py-2 rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none"
                    rows="3"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Priority</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({...formData, priority: e.target.value})}
                      className="w-full bg-gray-700 text-white px-3 py-2 rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Recurrence</label>
                    <select
                      value={formData.recurrenceType}
                      onChange={(e) => setFormData({...formData, recurrenceType: e.target.value})}
                      className="w-full bg-gray-700 text-white px-3 py-2 rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Interval</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={formData.recurrenceInterval}
                    onChange={(e) => setFormData({...formData, recurrenceInterval: parseInt(e.target.value)})}
                    className="w-full bg-gray-700 text-white px-3 py-2 rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg transition-colors"
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Recurring Tasks List */}
        <div className="grid gap-6">
          {recurringTasks.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔄</div>
              <p className="text-gray-400 text-lg mb-4">No recurring tasks yet</p>
              <button
                onClick={() => setShowForm(true)}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors"
              >
                Create Your First Recurring Task
              </button>
            </div>
          ) : (
            recurringTasks.map((task) => (
              <div key={task.id} className="bg-gradient-to-r from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold text-white">{task.title}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        task.is_active ? 'text-green-400 bg-green-900/30' : 'text-gray-400 bg-gray-700/30'
                      }`}>
                        {task.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-gray-300 mb-3">{task.description}</p>
                    <div className="text-sm text-gray-400">
                      Repeats: {getRecurrenceText(task.recurrence_type, task.recurrence_interval)}
                    </div>
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => generateTasks(task.id)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition-colors"
                      disabled={!task.is_active}
                    >
                      Generate
                    </button>
                    <button
                      onClick={() => toggleActive(task.id)}
                      className={`px-3 py-1 rounded text-sm transition-colors ${
                        task.is_active 
                          ? 'bg-red-600 hover:bg-red-700 text-white' 
                          : 'bg-green-600 hover:bg-green-700 text-white'
                      }`}
                    >
                      {task.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default RecurringTasks;
import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const RecurringTasks = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view recurring tasks</div>
          <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">🔄 Recurring Tasks</h1>
          <p className="text-gray-300 text-lg">Automate repeating tasks</p>
        </div>

        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">🔁</div>
          <h2 className="text-2xl font-bold text-white mb-4">No Recurring Tasks</h2>
          <p className="text-gray-300 mb-6">
            Set up tasks that repeat automatically to save time.
          </p>
          <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors">
            Create Recurring Task
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecurringTasks;
