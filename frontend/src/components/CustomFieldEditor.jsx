import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Input, FieldTypeSelector, Toggle } from './ui/FormComponents';
import api from '../api/api';

const CustomFieldEditor = ({ groupCustomFields, taskCustomFields, onChange }) => {
  const [fields, setFields] = useState([]);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState({
    name: '',
    fieldType: 'text',
    options: [],
    isRequired: false,
    defaultValue: '',
    showInCard: true,
    isFilterable: true
  });

  const fieldTypes = [
    { value: 'text', label: 'Text', icon: '📝' },
    { value: 'number', label: 'Number', icon: '🔢' },
    { value: 'date', label: 'Date', icon: '📅' },
    { value: 'select', label: 'Select', icon: '📋' },
    { value: 'multi_select', label: 'Multi-select', icon: '☑️' },
    { value: 'people', label: 'People', icon: '👥' },
    { value: 'checkbox', label: 'Checkbox', icon: '✅' },
    { value: 'url', label: 'URL', icon: '🔗' },
    { value: 'files', label: 'Files', icon: '📎' },
    { value: 'formula', label: 'Formula', icon: '🧮' }
  ];

  useEffect(() => {
    // Initialize fields with existing custom fields and their values
    const initialFields = groupCustomFields.map(field => ({
      ...field,
      value: taskCustomFields.find(tcf => tcf.custom_field_id === field.id)?.value || field.default_value || ''
    }));
    setFields(initialFields);
  }, [groupCustomFields, taskCustomFields]);

  const handleFieldValueChange = (fieldId, value) => {
    const updatedFields = fields.map(field => 
      field.id === fieldId ? { ...field, value } : field
    );
    setFields(updatedFields);
    
    // Notify parent component
    onChange(updatedFields.map(field => ({
      customFieldId: field.id,
      value: field.value
    })));
  };

  const handleAddField = async () => {
    try {
      const response = await api.post('/custom-fields', newField);
      if (response.data.success) {
        const createdField = { ...response.data.data, value: newField.defaultValue || '' };
        setFields([...fields, createdField]);
        setNewField({
          name: '',
          fieldType: 'text',
          options: [],
          isRequired: false,
          defaultValue: '',
          showInCard: true,
          isFilterable: true
        });
        setShowAddField(false);
      }
    } catch (error) {
      console.error('Error creating custom field:', error);
    }
  };

  const renderFieldInput = (field) => {
    const commonProps = {
      value: field.value || '',
      onChange: (e) => handleFieldValueChange(field.id, e.target.value),
      className: "w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
      required: field.is_required
    };

    switch (field.field_type) {
      case 'text':
        return <Input placeholder={`Enter ${field.name.toLowerCase()}`} {...commonProps} />;
      
      case 'number':
        return <Input type="number" placeholder={`Enter ${field.name.toLowerCase()}`} {...commonProps} />;
      
      case 'date':
        return <Input type="date" {...commonProps} />;
      
      case 'url':
        return <Input type="url" placeholder="https://example.com" {...commonProps} />;
      
      case 'checkbox':
        return (
          <Toggle
            checked={field.value === 'true' || field.value === true}
            onChange={(checked) => handleFieldValueChange(field.id, checked.toString())}
            label="Yes"
          />
        );
      
      case 'select':
        return (
          <select className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800" {...commonProps}>
            <option value="">Select an option</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>{option}</option>
            ))}
          </select>
        );
      
      case 'multi_select':
        const selectedValues = field.value ? field.value.split(',') : [];
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <Toggle
                key={index}
                checked={selectedValues.includes(option)}
                onChange={(checked) => {
                  const newValues = checked
                    ? [...selectedValues, option]
                    : selectedValues.filter(v => v !== option);
                  handleFieldValueChange(field.id, newValues.join(','));
                }}
                label={option}
              />
            ))}
          </div>
        );
      
      case 'people':
        return <Input placeholder="@username" {...commonProps} />;
      
      case 'files':
        return (
          <input
            type="file"
            multiple
            onChange={(e) => {
              const fileNames = Array.from(e.target.files).map(f => f.name).join(', ');
              handleFieldValueChange(field.id, fileNames);
            }}
            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
          />
        );
      
      case 'formula':
        return (
          <div className="bg-gray-50 px-4 py-3 rounded-xl text-sm text-gray-600">
            Formula fields are read-only
          </div>
        );
      
      default:
        return <Input placeholder={`Enter ${field.name.toLowerCase()}`} {...commonProps} />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-700">Custom Fields</h3>
        <motion.button
          type="button"
          onClick={() => setShowAddField(!showAddField)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-2 rounded-lg font-medium hover:from-indigo-600 hover:to-purple-600 transition-all duration-200 flex items-center gap-2"
        >
          <span>➕</span>
          Add Field
        </motion.button>
      </div>

      {/* Existing Fields */}
      <AnimatePresence>
        {fields.map((field) => (
          <motion.div
            key={field.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-gray-50 p-4 rounded-xl border border-gray-200"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">
                  {fieldTypes.find(t => t.value === field.field_type)?.icon || '📝'}
                </span>
                <label className="text-sm font-semibold text-gray-700">
                  {field.name}
                  {field.is_required && <span className="text-red-500 ml-1">*</span>}
                </label>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                {field.show_in_card && <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Card</span>}
                {field.is_filterable && <span className="bg-green-100 text-green-700 px-2 py-1 rounded">Filter</span>}
              </div>
            </div>
            
            {renderFieldInput(field)}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Add New Field Form */}
      <AnimatePresence>
        {showAddField && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-indigo-50 p-4 rounded-xl border border-indigo-200 space-y-4"
          >
            <h4 className="text-sm font-semibold text-gray-700">Add New Field</h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Field Name
                </label>
                <Input
                  value={newField.name}
                  onChange={(e) => setNewField({ ...newField, name: e.target.value })}
                  placeholder="Enter field name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Field Type
                </label>
                <FieldTypeSelector
                  value={newField.fieldType}
                  onChange={(fieldType) => setNewField({ ...newField, fieldType })}
                  options={fieldTypes}
                />
              </div>
            </div>

            {/* Options for select/multi-select */}
            {(newField.fieldType === 'select' || newField.fieldType === 'multi_select') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Options (one per line)
                </label>
                <textarea
                  value={newField.options.join('\n')}
                  onChange={(e) => setNewField({ 
                    ...newField, 
                    options: e.target.value.split('\n').filter(opt => opt.trim()) 
                  })}
                  placeholder="Option 1&#10;Option 2&#10;Option 3"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            )}

            <div className="space-y-3">
              <Toggle
                checked={newField.isRequired}
                onChange={(checked) => setNewField({ ...newField, isRequired: checked })}
                label="Required"
              />
              
              <Toggle
                checked={newField.showInCard}
                onChange={(checked) => setNewField({ ...newField, showInCard: checked })}
                label="Show in card"
              />
              
              <Toggle
                checked={newField.isFilterable}
                onChange={(checked) => setNewField({ ...newField, isFilterable: checked })}
                label="Filterable"
              />
            </div>

            <div className="flex gap-3">
              <motion.button
                type="button"
                onClick={handleAddField}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
              >
                Add Field
              </motion.button>
              
              <button
                type="button"
                onClick={() => setShowAddField(false)}
                className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {fields.length === 0 && !showAddField && (
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">📝</div>
          <p>No custom fields yet. Add your first field to get started!</p>
        </div>
      )}
    </div>
  );
};

export default CustomFieldEditor;