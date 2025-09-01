import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, X, Eye, Calendar, Clock, Settings, FileText } from 'lucide-react';
import { StyledInput, StyledTextarea, StyledSelect, StyledButton, AIToggle } from '../components/ui/FormComponents';
import RecurrenceSelector from '../components/RecurrenceSelector';
import CustomFieldEditor from '../components/CustomFieldEditor';
import TaskPreview from '../components/TaskPreview';
import { taskService } from '../services/taskService';
import { customFieldService } from '../services/customFieldService';
import { taskTemplateService } from '../services/taskTemplateService';

const CreateTask = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    dueTime: '',
    recurrence: {
      type: 'none',
      interval: 1,
      daysOfWeek: [],
      endDate: ''
    },
    timeWindow: {
      start: '',
      end: ''
    },
    customFields: {},
    smartAssignment: false
  });

  const [availableFields, setAvailableFields] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [expandedSections, setExpandedSections] = useState({
    basics: true,
    scheduling: false,
    advanced: false
  });

  useEffect(() => {
    loadCustomFields();
    loadTemplates();
  }, []);

  const loadCustomFields = async () => {
    try {
      const fields = await customFieldService.getAll();
      setAvailableFields(fields);
    } catch (error) {
      console.error('Failed to load custom fields:', error);
    }
  };

  const loadTemplates = async () => {
    try {
      const templateList = await taskTemplateService.getAll();
      setTemplates(templateList);
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNestedChange = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  const handleCustomFieldChange = (fieldId, value) => {
    setFormData(prev => ({
      ...prev,
      customFields: {
        ...prev.customFields,
        [fieldId]: value
      }
    }));
  };

  const handleTemplateSelect = async (templateId) => {
    if (!templateId) {
      setSelectedTemplate('');
      return;
    }

    try {
      const template = await taskTemplateService.getById(templateId);
      setFormData({
        ...formData,
        title: template.name,
        description: template.description || '',
        priority: template.priority || 'medium',
        recurrence: template.recurrence || { type: 'none', interval: 1, daysOfWeek: [], endDate: '' },
        customFields: template.customFields || {}
      });
      setSelectedTemplate(templateId);
    } catch (error) {
      console.error('Failed to load template:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const taskData = {
        ...formData,
        dueDateTime: formData.dueDate && formData.dueTime 
          ? `${formData.dueDate}T${formData.dueTime}` 
          : formData.dueDate || null
      };

      await taskService.create(taskData);
      navigate('/tasks');
    } catch (error) {
      console.error('Failed to create task:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const SectionHeader = ({ icon, title, section, count }) => (
    <button
      type="button"
      onClick={() => toggleSection(section)}
      className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors rounded-lg border border-gray-200 mb-4"
    >
      <div className="flex items-center gap-3">
        {icon}
        <span className="font-medium text-gray-900">{title}</span>
        {count && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">{count}</span>}
      </div>
      {expandedSections[section] ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
    </button>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">Create New Task</h1>
              <p className="text-gray-600">Build your task with all the details and watch it come to life</p>
            </div>
            <button
              onClick={() => navigate('/tasks')}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Template Selection */}
                {templates.length > 0 && (
                  <div className="pb-4 border-b border-gray-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      📋 Start from Template
                    </label>
                    <StyledSelect
                      value={selectedTemplate}
                      onChange={(e) => handleTemplateSelect(e.target.value)}
                    >
                      <option value="">Create from scratch</option>
                      {templates.map(template => (
                        <option key={template.id} value={template.id}>
                          {template.name}
                        </option>
                      ))}
                    </StyledSelect>
                  </div>
                )}

                {/* Section 1: Basics */}
                <div>
                  <SectionHeader icon={<FileText className="w-5 h-5 text-blue-600" />} title="Basics" section="basics" />
                  {expandedSections.basics && (
                    <div className="space-y-4 pl-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Task Title *
                        </label>
                        <StyledInput
                          type="text"
                          value={formData.title}
                          onChange={(e) => handleInputChange('title', e.target.value)}
                          placeholder="What needs to be done?"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Description
                        </label>
                        <StyledTextarea
                          value={formData.description}
                          onChange={(e) => handleInputChange('description', e.target.value)}
                          placeholder="Add more details about this task..."
                          rows={3}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Priority
                          </label>
                          <StyledSelect
                            value={formData.priority}
                            onChange={(e) => handleInputChange('priority', e.target.value)}
                          >
                            <option value="low">🌱 Low</option>
                            <option value="medium">⚡ Medium</option>
                            <option value="high">🔥 High</option>
                          </StyledSelect>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Due Date
                          </label>
                          <StyledInput
                            type="date"
                            value={formData.dueDate}
                            onChange={(e) => handleInputChange('dueDate', e.target.value)}
                          />
                        </div>
                      </div>

                      {formData.dueDate && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Due Time (Optional)
                          </label>
                          <StyledInput
                            type="time"
                            value={formData.dueTime}
                            onChange={(e) => handleInputChange('dueTime', e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 2: Scheduling */}
                <div>
                  <SectionHeader 
                    icon={<Clock className="w-5 h-5 text-purple-600" />}
                    title="Scheduling" 
                    section="scheduling" 
                    count={formData.recurrence.type !== 'none' ? '1' : null}
                  />
                  {expandedSections.scheduling && (
                    <div className="space-y-4 pl-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Recurrence Pattern
                        </label>
                        <RecurrenceSelector
                          value={formData.recurrence}
                          onChange={(recurrence) => handleInputChange('recurrence', recurrence)}
                        />
                      </div>

                      {formData.recurrence.type !== 'none' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-3">
                            Time Window (Optional)
                          </label>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">Start Time</label>
                              <StyledInput
                                type="time"
                                value={formData.timeWindow.start}
                                onChange={(e) => handleNestedChange('timeWindow', 'start', e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">End Time</label>
                              <StyledInput
                                type="time"
                                value={formData.timeWindow.end}
                                onChange={(e) => handleNestedChange('timeWindow', 'end', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 3: Advanced */}
                <div>
                  <SectionHeader 
                    icon={<Settings className="w-5 h-5 text-green-600" />}
                    title="Advanced" 
                    section="advanced" 
                    count={Object.keys(formData.customFields).length > 0 || formData.smartAssignment ? '1' : null}
                  />
                  {expandedSections.advanced && (
                    <div className="space-y-6 pl-4">
                      {/* Custom Fields */}
                      {availableFields.length > 0 && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-3">
                            Custom Fields
                          </label>
                          <CustomFieldEditor
                            fields={availableFields}
                            values={formData.customFields}
                            onChange={handleCustomFieldChange}
                          />
                        </div>
                      )}

                      {/* Smart Assignment */}
                      <div className="border-t pt-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">
                              🧠 Smart Assignment
                            </label>
                            <p className="text-xs text-gray-500 mt-1">
                              Let AI suggest the best team member for this task
                            </p>
                          </div>
                          <AIToggle
                            checked={formData.smartAssignment}
                            onChange={(checked) => handleInputChange('smartAssignment', checked)}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </form>
            </div>

            {/* Fixed Action Buttons */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mt-6">
              <div className="flex gap-3">
                <StyledButton
                  type="button"
                  variant="secondary"
                  onClick={() => navigate('/tasks')}
                  className="flex-1"
                >
                  Cancel
                </StyledButton>
                <StyledButton
                  type="submit"
                  disabled={isLoading || !formData.title.trim()}
                  className="flex-1"
                  onClick={handleSubmit}
                >
                  {isLoading ? 'Creating...' : 'Create Task'}
                </StyledButton>
              </div>
            </div>
          </div>

          {/* Preview Section */}
          <div className="lg:col-span-1">
            {showPreview ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Live Preview
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowPreview(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <TaskPreview
                  task={formData}
                  customFields={availableFields}
                />
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center justify-center sticky top-6">
                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <Eye className="w-5 h-5" />
                  Show Preview
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTask;