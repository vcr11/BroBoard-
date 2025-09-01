import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/api';

const EnhancedTaskTemplates = ({ isOpen, onClose, onTemplateSelected, onTaskCreated }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('my');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const tabs = [
    { id: 'my', label: 'My Templates', icon: '👤' },
    { id: 'group', label: 'Group Templates', icon: '👥' },
    { id: 'starter', label: 'Starter Kits', icon: '🚀' }
  ];

  useEffect(() => {
    if (isOpen) {
      fetchTemplates();
    }
  }, [isOpen, activeTab]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const scope = activeTab === 'my' ? 'personal' : 'group';
      const response = await api.get(`/task-templates?scope=${scope}`);
      
      if (response.data.success) {
        setTemplates(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template);
    if (onTemplateSelected) {
      onTemplateSelected(template);
    }
  };

  const handleCreateTask = async (template, generateMultiple = false) => {
    try {
      if (generateMultiple && template.recurrence_type !== 'one_time') {
        // Generate recurring tasks
        const startDate = new Date().toISOString().split('T')[0];
        const endDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; // 3 months
        
        const response = await api.post(`/task-templates/${template.id}/generate-recurring`, {
          startDate,
          endDate
        });
        
        if (response.data.success) {
          onTaskCreated && onTaskCreated(response.data.data);
          onClose();
        }
      } else {
        // Create single task
        const response = await api.post(`/task-templates/${template.id}/create-task`);
        
        if (response.data.success) {
          onTaskCreated && onTaskCreated([response.data.data]);
          onClose();
        }
      }
    } catch (error) {
      console.error('Error creating task from template:', error);
    }
  };

  const handlePreviewSchedule = async (template) => {
    try {
      const startDate = new Date().toISOString().split('T')[0];
      const endDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const response = await api.post(`/task-templates/${template.id}/preview-schedule`, {
        startDate,
        endDate
      });
      
      if (response.data.success) {
        setPreviewData(response.data.data);
        setShowPreview(true);
      }
    } catch (error) {
      console.error('Error previewing schedule:', error);
    }
  };

  const filteredTemplates = templates.filter(template =>
    template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    template.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRecurrenceIcon = (type) => {
    switch (type) {
      case 'weekly': return '📆';
      case 'biweekly': return '🗓️';
      case 'monthly': return '📊';
      case 'advanced': return '⚙️';
      default: return '📅';
    }
  };

  const getRecurrenceLabel = (type) => {
    switch (type) {
      case 'weekly': return 'Weekly';
      case 'biweekly': return 'Biweekly';
      case 'monthly': return 'Monthly';
      case 'advanced': return 'Advanced';
      default: return 'One-time';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                📋 Task Templates
              </h2>
              <p className="text-indigo-100 mt-1">Choose a template to create tasks quickly</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mt-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-white text-indigo-600 shadow-lg'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="p-6 border-b border-gray-200">
          <div className="relative">
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 placeholder-gray-400 text-gray-800"
            />
            <svg className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Templates Grid */}
        <div className="p-6 overflow-y-auto max-h-96">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <span className="ml-3 text-gray-600">Loading templates...</span>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📋</div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No templates found</h3>
              <p className="text-gray-500">
                {searchQuery ? 'Try adjusting your search terms' : 'Create your first template to get started'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map((template) => (
                <motion.div
                  key={template.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-200"
                >
                  {/* Template Header */}
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-800 text-lg">{template.name}</h3>
                      <div className="flex items-center gap-1 text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">
                        <span>{getRecurrenceIcon(template.recurrence_type)}</span>
                        <span>{getRecurrenceLabel(template.recurrence_type)}</span>
                      </div>
                    </div>
                    
                    {template.description && (
                      <p className="text-gray-600 text-sm mb-3">{template.description}</p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <span>📊</span>
                        Priority: {template.default_priority}
                      </span>
                      {template.custom_fields_count > 0 && (
                        <span className="flex items-center gap-1">
                          <span>📝</span>
                          {template.custom_fields_count} fields
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Template Actions */}
                  <div className="p-4 space-y-3">
                    <div className="flex gap-2">
                      <motion.button
                        onClick={() => handleCreateTask(template)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2 px-3 rounded-lg font-medium hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 text-sm"
                      >
                        Apply
                      </motion.button>
                      
                      {template.recurrence_type !== 'one_time' && (
                        <motion.button
                          onClick={() => handleCreateTask(template, true)}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="flex-1 bg-green-600 text-white py-2 px-3 rounded-lg font-medium hover:bg-green-700 transition-all duration-200 text-sm"
                        >
                          Create Series
                        </motion.button>
                      )}
                    </div>

                    {template.recurrence_type !== 'one_time' && (
                      <button
                        onClick={() => handlePreviewSchedule(template)}
                        className="w-full text-indigo-600 hover:text-indigo-700 py-2 text-sm font-medium transition-colors flex items-center justify-center gap-1"
                      >
                        <span>👁️</span>
                        Preview Schedule
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 bg-gray-50">
          <div className="flex justify-between items-center">
            <p className="text-gray-600 text-sm">
              💡 Tip: Templates include default values, custom fields, and recurrence patterns
            </p>
            <button
              onClick={onClose}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </motion.div>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && previewData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-gray-800">Schedule Preview</h3>
                  <button
                    onClick={() => setShowPreview(false)}
                    className="text-gray-400 hover:text-gray-600 p-1"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="p-6 overflow-y-auto max-h-96">
                <div className="space-y-3">
                  {previewData.preview.map((instance, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-800">{instance.title}</div>
                        <div className="text-sm text-gray-600">{new Date(instance.date).toLocaleDateString()}</div>
                      </div>
                      <div className={`px-2 py-1 rounded text-xs font-medium ${
                        instance.priority === 'high' ? 'bg-red-100 text-red-700' :
                        instance.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {instance.priority}
                      </div>
                    </div>
                  ))}
                </div>

                {previewData.hasMore && (
                  <div className="mt-4 text-center text-gray-500 text-sm">
                    ... and {previewData.totalInstances - previewData.preview.length} more instances
                  </div>
                )}

                <div className="mt-6 text-center">
                  <div className="text-lg font-semibold text-gray-800">
                    Total: {previewData.totalInstances} tasks
                  </div>
                  <div className="text-sm text-gray-600">
                    Over the next 3 months
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EnhancedTaskTemplates;