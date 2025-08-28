
import React, { useState } from 'react';
import { taskAPI } from '../api/api';

const TaskTemplates = ({ onTemplateSelect, onClose }) => {
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const templates = [
    {
      id: 'kitchen-weekly',
      name: 'Weekly Kitchen Deep Clean',
      description: 'Complete kitchen cleaning routine',
      tasks: [
        { title: 'Clean Stovetop', description: 'Deep clean stovetop and burners', priority: 'medium' },
        { title: 'Clean Refrigerator', description: 'Clean shelves and remove expired items', priority: 'medium' },
        { title: 'Mop Kitchen Floor', description: 'Sweep and mop the entire kitchen floor', priority: 'high' },
        { title: 'Clean Sink & Counters', description: 'Disinfect sink and wipe all counters', priority: 'high' }
      ],
      recurrence: 'weekly',
      category: 'Kitchen'
    },
    {
      id: 'bathroom-weekly',
      name: 'Weekly Bathroom Maintenance',
      description: 'Complete bathroom cleaning routine',
      tasks: [
        { title: 'Clean Toilet', description: 'Clean and disinfect toilet inside and out', priority: 'high' },
        { title: 'Clean Shower/Tub', description: 'Scrub shower walls, tub, and fixtures', priority: 'medium' },
        { title: 'Clean Mirror & Sink', description: 'Clean mirror and disinfect sink area', priority: 'medium' },
        { title: 'Mop Bathroom Floor', description: 'Sweep and mop bathroom floor', priority: 'medium' }
      ],
      recurrence: 'weekly',
      category: 'Bathroom'
    },
    {
      id: 'living-room-weekly',
      name: 'Weekly Living Room Tidy',
      description: 'Keep common areas clean and organized',
      tasks: [
        { title: 'Vacuum Living Room', description: 'Vacuum carpets and furniture', priority: 'medium' },
        { title: 'Dust Surfaces', description: 'Dust all tables, shelves, and electronics', priority: 'low' },
        { title: 'Organize Common Areas', description: 'Put items back in their place', priority: 'medium' },
        { title: 'Empty Trash', description: 'Empty all trash bins and replace bags', priority: 'high' }
      ],
      recurrence: 'weekly',
      category: 'Living Areas'
    },
    {
      id: 'monthly-deep-clean',
      name: 'Monthly Deep Clean',
      description: 'Comprehensive monthly cleaning tasks',
      tasks: [
        { title: 'Clean Windows', description: 'Clean all windows inside and out', priority: 'low' },
        { title: 'Deep Clean Appliances', description: 'Clean inside microwave, oven, dishwasher', priority: 'medium' },
        { title: 'Organize Pantry/Storage', description: 'Organize and inventory storage areas', priority: 'low' },
        { title: 'Vacuum Under Furniture', description: 'Move furniture and vacuum underneath', priority: 'medium' }
      ],
      recurrence: 'monthly',
      category: 'Deep Cleaning'
    }
  ];

  const handleCreateFromTemplate = async (template) => {
    try {
      const today = new Date();
      const dueDate = new Date(today);
      
      // Set due date based on recurrence
      if (template.recurrence === 'weekly') {
        dueDate.setDate(today.getDate() + 7);
      } else if (template.recurrence === 'monthly') {
        dueDate.setMonth(today.getMonth() + 1);
      }

      // Create recurring task set
      for (const task of template.tasks) {
        const newTask = {
          ...task,
          dueDate: dueDate.toISOString().split('T')[0],
          category: template.category,
          isRecurring: true,
          recurrencePattern: template.recurrence
        };
        
        await taskAPI.createTask(newTask);
      }

      onTemplateSelect(template);
      onClose();
    } catch (error) {
      console.error('Error creating tasks from template:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">Task Templates</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white text-2xl"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {templates.map((template) => (
              <div
                key={template.id}
                className={`bg-gray-700 rounded-lg p-4 border cursor-pointer transition-all ${
                  selectedTemplate?.id === template.id
                    ? 'border-blue-500 bg-gray-600'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
                onClick={() => setSelectedTemplate(template)}
              >
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-semibold text-white">{template.name}</h3>
                  <span className="bg-blue-600 text-white px-2 py-1 rounded text-xs">
                    {template.recurrence}
                  </span>
                </div>
                
                <p className="text-gray-300 text-sm mb-3">{template.description}</p>
                
                <div className="space-y-2">
                  <h4 className="text-white font-medium text-sm">Included Tasks:</h4>
                  {template.tasks.map((task, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${
                        task.priority === 'high' ? 'bg-red-500' :
                        task.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                      }`}></span>
                      <span className="text-gray-300 text-sm">{task.title}</span>
                    </div>
                  ))}
                </div>

                {selectedTemplate?.id === template.id && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCreateFromTemplate(template);
                    }}
                    className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded transition-colors"
                  >
                    Create {template.tasks.length} Tasks
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskTemplates;
