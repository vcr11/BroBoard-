import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskAPI } from '../api/api';
import TaskTemplates from '../components/TaskTemplates';
import AITaskSuggestions from '../components/AITaskSuggestions';

function CreateTask() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: ''
  });

  const [aiSearchContext, setAiSearchContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleTemplateSelect = (template) => {
    setFormData({
      title: template.title,
      description: template.description,
      priority: template.priority || 'medium',
      dueDate: ''
    });
    setShowTemplates(false); // Close modal after selection
  };

  const handleTemplateTasksCreated = (tasks) => {
    setSuccess(`Successfully created ${tasks.length} tasks from template!`);
    setTimeout(() => {
      navigate('/dashboard');
    }, 1500);
  };

  const handleOpenTemplates = () => {
    setShowTemplates(true);
    setError('');
  };

  const handleCloseTemplates = () => {
    setShowTemplates(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.description.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await taskAPI.createTask(formData);

      if (response.data.success) {
        setSuccess('Task created successfully!');
        setFormData({
          title: '',
          description: '',
          priority: 'medium',
          dueDate: ''
        });

        // Redirect to dashboard after a short delay
        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      } else {
        setError(response.data.error || 'Failed to create task');
      }
    } catch (error) {
      console.error('Error creating task:', error);
      if (error.response?.data?.error) {
        setError(error.response.data.error);
      } else if (error.code === 'ERR_NETWORK') {
        setError('Unable to connect to server. Please check if the backend is running.');
      }
      else {
        setError('Failed to create task. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Assume user is available globally or fetched elsewhere.
  // For demonstration, let's simulate a user object.
  const user = JSON.parse(localStorage.getItem('user'));


  return (
    <div className="min-h-screen bg-gray-900 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-gray-800 p-8 rounded-lg shadow-md">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white">Create New Task</h1>
              <p className="text-gray-400 mt-2">Add a new task for your group</p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded mb-6">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-500/10 border border-green-500 text-green-400 px-4 py-3 rounded mb-6">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* AI Task Suggestions */}
              <AITaskSuggestions
                userId={user?.id}
                onTaskSelect={handleTemplateSelect}
                searchQuery={aiSearchContext || formData.title}
              />

              {/* Task Templates Button */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleOpenTemplates}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
                >
                  📋 Use Task Template
                </button>
              </div>

              {/* Create Task Form */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Task Title
                </label>
                <input
                  type="text"
                  name="title"
                  placeholder="Enter task title (AI will suggest similar tasks)"
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({...formData, title: e.target.value});
                    setAiSearchContext(e.target.value);
                  }}
                  className="w-full p-3 rounded-lg bg-gray-700 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows={4}
                  className="w-full p-3 rounded-lg bg-gray-700 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
                  placeholder="Enter task description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  className="w-full p-3 rounded-lg bg-gray-700 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Due Date (Optional)
                </label>
                <input
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleChange}
                  className="w-full p-3 rounded-lg bg-gray-700 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white py-3 rounded-lg font-semibold transition duration-200"
                >
                  {loading ? 'Creating Task...' : 'Create Task'}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition duration-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Task Templates Modal */}
      <TaskTemplates
        isOpen={showTemplates}
        onClose={handleCloseTemplates}
        onTaskCreated={handleTemplateTasksCreated}
      />
    </div>
  );
}

export default CreateTask;