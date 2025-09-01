import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Select, TimeInput, Toggle } from './ui/FormComponents';

const RecurrenceSelector = ({ value, onChange, onPreview }) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const recurrenceTypes = [
    { value: 'one_time', label: 'One-time', icon: '📅' },
    { value: 'weekly', label: 'Weekly', icon: '📆' },
    { value: 'biweekly', label: 'Biweekly', icon: '🗓️' },
    { value: 'monthly', label: 'Monthly', icon: '📊' },
    { value: 'advanced', label: 'Advanced', icon: '⚙️' }
  ];

  const weekdays = [
    { value: 1, label: 'Mon', short: 'M' },
    { value: 2, label: 'Tue', short: 'T' },
    { value: 3, label: 'Wed', short: 'W' },
    { value: 4, label: 'Thu', short: 'T' },
    { value: 5, label: 'Fri', short: 'F' },
    { value: 6, label: 'Sat', short: 'S' },
    { value: 0, label: 'Sun', short: 'S' }
  ];

  const handleRecurrenceChange = (type) => {
    let newValue = { type, config: {} };
    
    switch (type) {
      case 'weekly':
        newValue.config = { days: [1] }; // Default to Monday
        break;
      case 'biweekly':
        newValue.config = { days: [1], anchorWeek: 0 };
        break;
      case 'monthly':
        newValue.config = { byDate: true, date: 1 };
        break;
      case 'advanced':
        newValue.config = { 
          startDate: new Date().toISOString().split('T')[0],
          endDate: null,
          occurrences: null,
          skipHolidays: false
        };
        break;
      default:
        newValue.config = {};
    }
    
    onChange(newValue);
  };

  const updateConfig = (updates) => {
    onChange({
      ...value,
      config: { ...value.config, ...updates }
    });
  };

  const toggleWeekday = (day) => {
    const currentDays = value.config?.days || [];
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day].sort();
    
    updateConfig({ days: newDays });
  };

  return (
    <div className="space-y-4">
      {/* Recurrence Type Selector */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">
          Recurrence
        </label>
        <div className="grid grid-cols-5 gap-2">
          {recurrenceTypes.map((type) => (
            <motion.button
              key={type.value}
              type="button"
              onClick={() => handleRecurrenceChange(type.value)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`p-3 rounded-xl border-2 transition-all duration-200 ${
                value.type === type.value
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-lg'
                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <div className="flex flex-col items-center space-y-1">
                <span className="text-lg">{type.icon}</span>
                <span className="text-xs font-semibold">{type.label}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Weekly Configuration */}
      {value.type === 'weekly' && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-blue-50 p-4 rounded-xl border border-blue-200"
        >
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Choose days:</h4>
          <div className="flex gap-2">
            {weekdays.map((day) => (
              <button
                key={day.value}
                type="button"
                onClick={() => toggleWeekday(day.value)}
                className={`w-10 h-10 rounded-full text-sm font-semibold transition-all ${
                  value.config?.days?.includes(day.value)
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {day.short}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Biweekly Configuration */}
      {value.type === 'biweekly' && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-purple-50 p-4 rounded-xl border border-purple-200 space-y-4"
        >
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Choose days:</h4>
            <div className="flex gap-2">
              {weekdays.map((day) => (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleWeekday(day.value)}
                  className={`w-10 h-10 rounded-full text-sm font-semibold transition-all ${
                    value.config?.days?.includes(day.value)
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {day.short}
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Anchor week:
            </label>
            <Select
              options={[
                { value: 0, label: 'This week' },
                { value: 1, label: 'Next week' }
              ]}
              value={value.config?.anchorWeek || 0}
              onChange={(anchorWeek) => updateConfig({ anchorWeek })}
              placeholder="Select anchor week"
            />
          </div>
        </motion.div>
      )}

      {/* Monthly Configuration */}
      {value.type === 'monthly' && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-green-50 p-4 rounded-xl border border-green-200 space-y-4"
        >
          <div className="flex gap-4">
            <Toggle
              checked={value.config?.byDate}
              onChange={(checked) => updateConfig({ byDate: checked, byWeekday: !checked })}
              label="By date"
            />
            <Toggle
              checked={value.config?.byWeekday}
              onChange={(checked) => updateConfig({ byDate: !checked, byWeekday: checked })}
              label="By weekday pattern"
            />
          </div>

          {value.config?.byDate && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Day of month:
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={value.config?.date || 1}
                onChange={(e) => updateConfig({ date: parseInt(e.target.value) })}
                className="w-20 px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
              />
            </div>
          )}

          {value.config?.byWeekday && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Occurrence:
                </label>
                <Select
                  options={[
                    { value: '1', label: '1st' },
                    { value: '2', label: '2nd' },
                    { value: '3', label: '3rd' },
                    { value: '4', label: '4th' },
                    { value: 'last', label: 'Last' }
                  ]}
                  value={value.config?.weekdayPattern?.occurrence || '1'}
                  onChange={(occurrence) => updateConfig({ 
                    weekdayPattern: { 
                      ...value.config?.weekdayPattern, 
                      occurrence: occurrence === 'last' ? 'last' : parseInt(occurrence)
                    }
                  })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Day of week:
                </label>
                <Select
                  options={weekdays.map(day => ({ value: day.value, label: day.label }))}
                  value={value.config?.weekdayPattern?.dayOfWeek || 1}
                  onChange={(dayOfWeek) => updateConfig({ 
                    weekdayPattern: { 
                      ...value.config?.weekdayPattern, 
                      dayOfWeek: parseInt(dayOfWeek)
                    }
                  })}
                />
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Advanced Configuration */}
      {value.type === 'advanced' && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-orange-50 p-4 rounded-xl border border-orange-200 space-y-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Start date:
              </label>
              <input
                type="date"
                value={value.config?.startDate || ''}
                onChange={(e) => updateConfig({ startDate: e.target.value })}
                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                End date (optional):
              </label>
              <input
                type="date"
                value={value.config?.endDate || ''}
                onChange={(e) => updateConfig({ endDate: e.target.value || null })}
                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Max occurrences (optional):
            </label>
            <input
              type="number"
              min="1"
              value={value.config?.occurrences || ''}
              onChange={(e) => updateConfig({ occurrences: e.target.value ? parseInt(e.target.value) : null })}
              placeholder="Leave empty for no limit"
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-800 placeholder-gray-400"
            />
          </div>

          <Toggle
            checked={value.config?.skipHolidays || false}
            onChange={(checked) => updateConfig({ skipHolidays: checked })}
            label="Skip holidays"
          />
        </motion.div>
      )}

      {/* Preview Button */}
      {value.type !== 'one_time' && onPreview && (
        <motion.button
          type="button"
          onClick={onPreview}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white py-2 px-4 rounded-lg font-medium hover:from-indigo-600 hover:to-purple-600 transition-all duration-200 flex items-center justify-center gap-2"
        >
          <span>👁️</span>
          Preview Schedule
        </motion.button>
      )}
    </div>
  );
};

export default RecurrenceSelector;