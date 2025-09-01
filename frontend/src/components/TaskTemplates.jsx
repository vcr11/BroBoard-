import React, { useState, useEffect } from 'react';
import api from '../api/api';

const TaskTemplates = ({ isOpen, onClose, onTaskCreated }) => {
  const [creating, setCreating] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const templates = [
    {
      id: 'kitchen-clean',
      title: 'Weekly Kitchen Deep Clean',
      description: 'Complete kitchen cleaning routine',
      frequency: 'weekly',
      tasks: [
        { title: 'Clean Stovetop & Oven', priority: 'high', estimatedTime: 15 },
        { title: 'Clean Refrigerator Inside & Out', priority: 'medium', estimatedTime: 20 },
        { title: 'Mop Kitchen Floor', priority: 'high', estimatedTime: 10 },
        { title: 'Clean Sink & Counters', priority: 'high', estimatedTime: 15 },
        { title: 'Wipe Down Cabinets', priority: 'medium', estimatedTime: 10 }
      ],
      color: 'from-blue-600 to-blue-700'
    },
    {
      id: 'bathroom-maintenance',
      title: 'Weekly Bathroom Maintenance',
      description: 'Complete bathroom cleaning routine',
      frequency: 'weekly',
      tasks: [
        { title: 'Clean Toilet & Sanitize', priority: 'high', estimatedTime: 10 },
        { title: 'Clean Shower/Tub & Tiles', priority: 'medium', estimatedTime: 20 },
        { title: 'Clean Mirror & Sink', priority: 'medium', estimatedTime: 10 },
        { title: 'Mop Bathroom Floor', priority: 'high', estimatedTime: 10 },
        { title: 'Replace Towels & Restock', priority: 'low', estimatedTime: 5 }
      ],
      color: 'from-purple-600 to-purple-700'
    },
    {
      id: 'living-room-tidy',
      title: 'Weekly Living Room Tidy',
      description: 'Keep common areas clean and organized',
      frequency: 'weekly',
      tasks: [
        { title: 'Vacuum Living Room & Rugs', priority: 'medium', estimatedTime: 15 },
        { title: 'Dust All Surfaces & Electronics', priority: 'low', estimatedTime: 15 },
        { title: 'Organize Common Areas', priority: 'medium', estimatedTime: 15 },
        { title: 'Empty All Trash Bins', priority: 'medium', estimatedTime: 5 },
        { title: 'Fluff Cushions & Fold Blankets', priority: 'low', estimatedTime: 5 }
      ],
      color: 'from-green-600 to-green-700'
    },
    {
      id: 'grocery-shopping',
      title: 'Weekly Grocery Run',
      description: 'Essential grocery shopping and meal prep',
      frequency: 'weekly',
      tasks: [
        { title: 'Check Pantry & Make List', priority: 'high', estimatedTime: 15 },
        { title: 'Grocery Shopping Trip', priority: 'high', estimatedTime: 60 },
        { title: 'Put Away Groceries', priority: 'medium', estimatedTime: 15 },
        { title: 'Meal Prep for Week', priority: 'medium', estimatedTime: 45 }
      ],
      color: 'from-emerald-600 to-teal-700'
    },
    {
      id: 'laundry-cycle',
      title: 'Laundry & Linens',
      description: 'Complete laundry and linen management',
      frequency: 'weekly',
      tasks: [
        { title: 'Collect & Sort Laundry', priority: 'medium', estimatedTime: 10 },
        { title: 'Wash & Dry Clothes', priority: 'medium', estimatedTime: 120 },
        { title: 'Fold & Put Away Laundry', priority: 'medium', estimatedTime: 30 },
        { title: 'Change Bed Sheets', priority: 'medium', estimatedTime: 15 }
      ],
      color: 'from-indigo-600 to-purple-700'
    },
    {
      id: 'monthly-deep-clean',
      title: 'Monthly Deep Clean',
      description: 'Comprehensive monthly cleaning tasks',
      frequency: 'monthly',
      tasks: [
        { title: 'Clean All Windows', priority: 'low', estimatedTime: 30 },
        { title: 'Deep Clean All Appliances', priority: 'medium', estimatedTime: 45 },
        { title: 'Organize Pantry & Storage', priority: 'low', estimatedTime: 30 },
        { title: 'Vacuum Under Furniture', priority: 'medium', estimatedTime: 20 },
        { title: 'Clean Light Fixtures', priority: 'low', estimatedTime: 25 },
        { title: 'Organize Closets', priority: 'low', estimatedTime: 40 }
      ],
      color: 'from-orange-600 to-red-700'
    }
  ];

  const createTasksFromTemplate = async (template) => {
    setCreating(template.id);
    setError('');

    try {
      const createdTasks = [];

      for (const task of template.tasks) {
        const taskData = {
          title: task.title,
          description: `${template.description} - ${task.title}`,
          priority: task.priority,
          dueDate: null // Let AI assignment handle due dates
        };

        const response = await api.post('/tasks', taskData);
        if (response.data.success) {
          createdTasks.push(response.data.task);
        }
      }

      if (createdTasks.length > 0) {
        onTaskCreated && onTaskCreated(createdTasks);
        onClose();
      } else {
        setError('Failed to create tasks from template');
      }

    } catch (error) {
      console.error('Error creating tasks from template:', error);
      setError('Failed to create tasks. Please try again.');
    } finally {
      setCreating(null);
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center">
              📋 Task Templates
            </h2>
            <p className="text-gray-400 mt-1">Choose a template to create multiple tasks at once</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-700 rounded-lg"
            aria-label="Close modal"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Templates Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {templates.map((template) => (
            <div key={template.id} className="bg-gray-700 rounded-lg overflow-hidden">
              {/* Template Header */}
              <div className={`bg-gradient-to-r ${template.color} p-4`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-white text-lg">{template.title}</h3>
                    <p className="text-blue-100 text-sm mt-1">{template.description}</p>
                  </div>
                  <span className="bg-white bg-opacity-20 text-white text-xs px-2 py-1 rounded-full">
                    {template.frequency}
                  </span>
                </div>
              </div>

              {/* Template Tasks */}
              <div className="p-4">
                <h4 className="text-gray-300 text-sm font-medium mb-3">Included Tasks:</h4>
                <div className="space-y-2 mb-4">
                  {template.tasks.map((task, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <div className="flex items-center">
                        <div className={`w-2 h-2 rounded-full mr-3 ${
                          task.priority === 'high' ? 'bg-red-400' :
                          task.priority === 'medium' ? 'bg-yellow-400' : 'bg-green-400'
                        }`}></div>
                        <span className="text-gray-300">{task.title}</span>
                      </div>
                      <span className="text-gray-500">{task.estimatedTime}min</span>
                    </div>
                  ))}
                </div>

                {/* Create Button */}
                <button
                  onClick={() => createTasksFromTemplate(template)}
                  disabled={creating === template.id}
                  className={`w-full bg-gradient-to-r ${template.color} hover:opacity-90 disabled:opacity-50 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center`}
                >
                  {creating === template.id ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Creating {template.tasks.length} Tasks...
                    </>
                  ) : (
                    `Create ${template.tasks.length} Tasks`
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-700 p-6 bg-gray-800">
          <div className="flex justify-between items-center">
            <p className="text-gray-400 text-sm">
              💡 Tip: Tasks will be created and can be assigned using AI or manually
            </p>
            <button
              onClick={onClose}
              className="bg-gray-600 hover:bg-gray-500 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskTemplates;