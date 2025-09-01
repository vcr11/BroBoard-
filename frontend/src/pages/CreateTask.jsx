import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, X, Eye, Sparkles, Calendar, Clock, Settings, FileText, Save, User } from 'lucide-react';
import { Input, Textarea, Select, Toggle } from '../components/ui/FormComponents';
import RecurrenceSelector from '../components/RecurrenceSelector';
import CustomFieldEditor from '../components/CustomFieldEditor';
import TaskPreview from '../components/TaskPreview';
import api from '../api/api';

const CreateTask = () => {
  const navigate = useNavigate();
  const titleRef = useRef(null);
  const [mode, setMode] = useState('quick');
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    dueTime: '',
    assignee: '',
    recurrence: { type: 'none', interval: 1, daysOfWeek: [], endDate: '' },
    timeWindow: { start: '', end: '' },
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
    assignment: false,
    customFields: false
  });

  const quickSteps = [
    { field: 'title', label: 'What needs to be done?', required: true },
    { field: 'priority', label: 'How urgent is this?', required: true },
    { field: 'dueDate', label: 'When is it due?', required: false },
    { field: 'assignee', label: 'Who should do this?', required: false }
  ];

  const priorityOptions = [
    { value: 'low', label: 'Low', icon: '🌱', bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    { value: 'medium', label: 'Medium', icon: '⚡', bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    { value: 'high', label: 'High', icon: '🔥', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' }
  ];

  const dueDateSuggestions = [
    { label: 'Today', value: new Date().toISOString().split('T')[0] },
    { label: 'Tomorrow', value: new Date(Date.now() + 86400000).toISOString().split('T')[0] },
    { label: 'This Week', value: new Date(Date.now() + (7 - new Date().getDay()) * 86400000).toISOString().split('T')[0] },
    { label: 'Next Week', value: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0] }
  ];

  const handleKeyDown = useCallback((e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (formData.title.trim()) handleSubmit(e);
    }
    if (e.key === 'Escape') {
      navigate('/tasks');
    }
  }, [formData.title]);

  useEffect(() => {
    loadCustomFields();
    loadTemplates();
    if (titleRef.current) titleRef.current.focus();
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const loadCustomFields = async () => {
    try {
      const response = await api.get('/custom-fields');
      if (response.data.success) {
        setAvailableFields(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load custom fields:', error);
    }
  };

  const loadTemplates = async () => {
    try {
      const response = await api.get('/task-templates');
      if (response.data.success) {
        setTemplates(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (mode === 'quick' && field === quickSteps[currentStep]?.field && value) {
      setTimeout(() => {
        if (currentStep < quickSteps.length - 1) {
          setCurrentStep(prev => prev + 1);
        }
      }, 300);
    }
  };

  const handleNestedChange = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: { ...prev[parent], [field]: value }
    }));
  };

  const handleCustomFieldChange = (fieldId, value) => {
    setFormData(prev => ({
      ...prev,
      customFields: { ...prev.customFields, [fieldId]: value }
    }));
  };

  const handleTemplateSelect = (templateId) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setFormData(prev => ({
        ...prev,
        title: template.title || prev.title,
        description: template.description || prev.description,
        priority: template.priority || prev.priority,
        customFields: { ...prev.customFields, ...template.customFields }
      }));
    }
    setSelectedTemplate(templateId);
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    
    setIsLoading(true);
    try {
      const taskData = {
        title: formData.title.trim(),
        description: formData.description.trim() || 'No description provided',
        priority: formData.priority,
        dueDate: formData.dueDate || null,
        dueTime: formData.dueTime || null,
        assignee: formData.assignee || null,
        recurrenceType: formData.recurrence.type,
        recurrenceConfig: formData.recurrence.type !== 'none' ? formData.recurrence : null,
        customFields: formData.customFields,
        smartAssignment: formData.smartAssignment
      };

      const response = await api.post('/tasks', taskData);
      if (response.data.success) {
        navigate('/tasks');
      }
    } catch (error) {
      console.error('Failed to create task:', error);
      alert('Failed to create task. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getProgressPercentage = () => {
    const requiredFields = ['title'];
    const filledRequired = requiredFields.filter(field => formData[field]?.trim()).length;
    return Math.round((filledRequired / requiredFields.length) * 100);
  };

  const QuickModeStep = ({ step, stepIndex, isActive }) => {
    if (!isActive && stepIndex > currentStep) return null;

    return (
      <div className={`p-6 rounded-xl border transition-all duration-200 ${
        isActive ? 'border-blue-200 bg-blue-50/30' : 'border-gray-200 bg-gray-50/20'
      }`}>
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${
            stepIndex < currentStep ? 'bg-green-500 text-white' : 
            isActive ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-600'
          }`}>
            {stepIndex < currentStep ? '✓' : stepIndex + 1}
          </div>
          <h3 className="font-medium text-gray-900">{step.label}</h3>
          {step.required && <span className="text-red-500 text-sm">*</span>}
        </div>

        {step.field === 'title' && (
          <Input
            ref={titleRef}
            type="text"
            value={formData.title}
            onChange={(e) => handleInputChange('title', e.target.value)}
            placeholder="e.g., Review quarterly report, Fix login bug..."
            maxLength={100}
            autoFocus
          />
        )}

        {step.field === 'priority' && (
          <div className="grid grid-cols-3 gap-3">
            {priorityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleInputChange('priority', option.value)}
                className={`p-3 rounded-lg border transition-all duration-150 ${
                  formData.priority === option.value
                    ? `${option.bg} ${option.border} ${option.text}`
                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                <div className="flex flex-col items-center space-y-1">
                  <span className="text-lg">{option.icon}</span>
                  <span className="text-sm font-medium">{option.label}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {step.field === 'dueDate' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {dueDateSuggestions.map((suggestion) => (
                <button
                  key={suggestion.label}
                  type="button"
                  onClick={() => handleInputChange('dueDate', suggestion.value)}
                  className={`p-2 rounded-lg border text-sm font-medium transition-all duration-150 ${
                    formData.dueDate === suggestion.value
                      ? 'border-blue-300 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
            <Input
              type="date"
              value={formData.dueDate}
              onChange={(e) => handleInputChange('dueDate', e.target.value)}
            />
          </div>
        )}

        {step.field === 'assignee' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleInputChange('assignee', 'later')}
              className={`w-full p-3 rounded-lg border text-sm font-medium transition-all duration-150 ${
                formData.assignee === 'later'
                  ? 'border-gray-300 bg-gray-50 text-gray-700'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
              }`}
            >
              Assign later
            </button>
            <Select
              value={formData.assignee}
              onChange={(value) => handleInputChange('assignee', value)}
              options={[
                { value: '', label: 'Choose assignee...' },
                { value: 'me', label: 'Assign to me' },
                { value: 'auto', label: 'Smart assignment' }
              ]}
            />
          </div>
        )}

        {isActive && currentStep < quickSteps.length - 1 && (
          <div className="flex justify-between mt-4">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={() => setCurrentStep(prev => prev - 1)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium transition-colors"
              >
                ← Back
              </button>
            )}
            <button
              type="button"
              onClick={() => setCurrentStep(prev => prev + 1)}
              disabled={step.required && !formData[step.field]?.trim()}
              className="ml-auto px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150"
            >
              Next →
            </button>
          </div>
        )}
      </div>
    );
  };

  const SectionCard = ({ icon, title, section, children }) => (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <button
        type="button"
        onClick={() => toggleSection(section)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors duration-150"
      >
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 text-white">
            {icon}
          </div>
          <span className="font-medium text-gray-900">{title}</span>
        </div>
        <div className={`transform transition-transform duration-150 ${
          expandedSections[section] ? 'rotate-180' : 'rotate-0'
        }`}>
          <ChevronDown className="w-4 h-4 text-gray-400" />
        </div>
      </button>
      
      {expandedSections[section] && (
        <div className="p-4 pt-0 border-t border-gray-50">
          {children}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100" style={{ paddingBottom: '80px' }}>
      {/* Header */}
      <div className="relative bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 pt-12 pb-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl mb-6">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">Create New Task</h1>
          <p className="text-lg text-blue-100 mb-6">Fast, focused task creation with all the power you need</p>
          
          {/* Mode Toggle */}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setMode('quick')}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-150 ${
                mode === 'quick' 
                  ? 'bg-white text-indigo-600' 
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              Quick
            </button>
            <button
              onClick={() => setMode('advanced')}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-150 ${
                mode === 'advanced' 
                  ? 'bg-white text-indigo-600' 
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              Advanced
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative -mt-8">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form Section */}
            <div className="lg:col-span-2">
              {mode === 'quick' ? (
                <div className="space-y-4">
                  {quickSteps.map((step, index) => (
                    <QuickModeStep
                      key={step.field}
                      step={step}
                      stepIndex={index}
                      isActive={index === currentStep}
                    />
                  ))}
                  
                  {currentStep >= quickSteps.length - 1 && (
                    <div className="text-center p-4">
                      <button
                        onClick={() => setMode('advanced')}
                        className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
                      >
                        Need more options? Switch to Advanced →
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Templates */}
                  {templates.length > 0 && (
                    <SectionCard icon={<FileText className="w-4 h-4" />} title="Templates" section="templates">
                      <Select
                        value={selectedTemplate}
                        onChange={handleTemplateSelect}
                        options={[
                          { value: '', label: 'Create from scratch' },
                          ...templates.map(template => ({ value: template.id, label: template.name }))
                        ]}
                      />
                    </SectionCard>
                  )}

                  {/* Basics */}
                  <SectionCard icon={<FileText className="w-4 h-4" />} title="Basics" section="basics">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Task Title *</label>
                        <Input
                          type="text"
                          value={formData.title}
                          onChange={(e) => handleInputChange('title', e.target.value)}
                          placeholder="What needs to be done?"
                          maxLength={100}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                        <Textarea
                          value={formData.description}
                          onChange={(e) => handleInputChange('description', e.target.value)}
                          placeholder="Add more details..."
                          rows={3}
                          maxLength={500}
                        />
                        <div className="text-xs text-gray-400 mt-1">{formData.description.length}/500</div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {priorityOptions.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleInputChange('priority', option.value)}
                            className={`p-3 rounded-lg border transition-all duration-150 ${
                              formData.priority === option.value
                                ? `${option.bg} ${option.border} ${option.text}`
                                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex flex-col items-center space-y-1">
                              <span className="text-lg">{option.icon}</span>
                              <span className="text-sm font-medium">{option.label}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </SectionCard>

                  {/* Scheduling */}
                  <SectionCard icon={<Calendar className="w-4 h-4" />} title="Scheduling" section="scheduling">
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                          <Input
                            type="date"
                            value={formData.dueDate}
                            onChange={(e) => handleInputChange('dueDate', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Due Time</label>
                          <Input
                            type="time"
                            value={formData.dueTime}
                            onChange={(e) => handleInputChange('dueTime', e.target.value)}
                          />
                        </div>
                      </div>

                      <RecurrenceSelector
                        value={formData.recurrence}
                        onChange={(recurrence) => handleInputChange('recurrence', recurrence)}
                      />
                    </div>
                  </SectionCard>

                  {/* Assignment */}
                  <SectionCard icon={<User className="w-4 h-4" />} title="Assignment" section="assignment">
                    <div className="space-y-4">
                      <Select
                        value={formData.assignee}
                        onChange={(value) => handleInputChange('assignee', value)}
                        options={[
                          { value: '', label: 'Unassigned' },
                          { value: 'me', label: 'Assign to me' },
                          { value: 'auto', label: 'Smart assignment' }
                        ]}
                      />
                      
                      <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                        <div>
                          <label className="block text-sm font-medium text-gray-700">Smart Assignment</label>
                          <p className="text-xs text-gray-500">Considers availability, workload, and skills</p>
                        </div>
                        <Toggle
                          checked={formData.smartAssignment}
                          onChange={(checked) => handleInputChange('smartAssignment', checked)}
                        />
                      </div>
                    </div>
                  </SectionCard>

                  {/* Custom Fields */}
                  {availableFields.length > 0 && (
                    <SectionCard icon={<Settings className="w-4 h-4" />} title="Custom Fields" section="customFields">
                      <CustomFieldEditor
                        fields={availableFields}
                        values={formData.customFields}
                        onChange={handleCustomFieldChange}
                      />
                    </SectionCard>
                  )}
                </div>
              )}
            </div>

            {/* Preview Section */}
            <div className="lg:col-span-1">
              <div className="sticky top-6">
                {showPreview ? (
                  <div className="bg-white rounded-xl border border-gray-100 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-medium text-gray-900 flex items-center gap-2">
                        <Eye className="w-4 h-4 text-blue-600" />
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
                    
                    <div className="w-full bg-gray-100 rounded-full h-1.5 mb-4">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${getProgressPercentage()}%` }}
                      />
                    </div>

                    <TaskPreview task={formData} customFields={availableFields} />
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-gray-100 p-6 flex items-center justify-center">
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
      </div>

      {/* Sticky Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t border-gray-200 shadow-sm z-50" style={{ height: '64px', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="max-w-5xl mx-auto px-6 h-full flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/tasks')}
            className="text-gray-500 hover:text-gray-700 font-medium transition-colors"
          >
            Cancel
          </button>
          
          <div className="hidden md:block text-xs text-gray-400">
            ⌘ + Enter to create • Esc to cancel
          </div>
          
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium border border-gray-200 transition-all duration-150"
            >
              <Save className="w-4 h-4 mr-2 inline" />
              Save Draft
            </button>
            
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isLoading || !formData.title.trim()}
              className="relative px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all duration-150"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Create Task
                </div>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTask;