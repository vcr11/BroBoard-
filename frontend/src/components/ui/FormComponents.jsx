import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const Input = ({ className = '', ...props }) => (
  <input
    className={`w-full px-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-transparent focus:border-transparent focus:shadow-lg focus:shadow-blue-500/20 focus:bg-gradient-to-r focus:from-blue-50 focus:to-purple-50 transition-all duration-300 placeholder-gray-400 text-gray-800 ${className}`}
    style={{
      backgroundImage: props.focused ? 'linear-gradient(135deg, #3B82F6, #8B5CF6)' : 'none',
      backgroundClip: props.focused ? 'padding-box' : 'initial',
      border: props.focused ? '2px solid transparent' : undefined
    }}
    {...props}
  />
);

export const Textarea = ({ className = '', ...props }) => (
  <textarea
    className={`w-full px-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-transparent focus:border-transparent focus:shadow-lg focus:shadow-blue-500/20 focus:bg-gradient-to-r focus:from-blue-50 focus:to-purple-50 transition-all duration-300 placeholder-gray-400 text-gray-800 resize-none ${className}`}
    {...props}
  />
);

export const Select = ({ options = [], value, onChange, placeholder = "Select an option", className = '', ...props }) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-transparent focus:border-transparent focus:shadow-lg focus:shadow-blue-500/20 transition-all duration-300 text-left flex items-center justify-between hover:bg-gray-50 hover:shadow-md"
        {...props}
      >
        <span className={selectedOption ? 'text-gray-800' : 'text-gray-400'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto"
          >
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors duration-200 first:rounded-t-xl last:rounded-b-xl text-gray-800"
              >
                {option.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
      )}
    </div>
  );
};

export const FieldTypeSelector = ({ value, onChange, options = [] }) => (
  <div className="grid grid-cols-2 gap-3">
    {options.map((option) => (
      <motion.button
        key={option.value}
        type="button"
        onClick={() => onChange(option.value)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`p-3 rounded-xl border-2 transition-all duration-200 flex items-center gap-3 ${
          value === option.value
            ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-lg'
            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
        }`}
      >
        <span className="text-lg">{option.icon}</span>
        <span className="font-medium text-sm">{option.label}</span>
      </motion.button>
    ))}
  </div>
);

export const Toggle = ({ checked, onChange, label, description, className = '', aiPowered = false }) => (
  <div className={`flex items-center justify-between ${className}`}>
    <div>
      {label && <div className="text-sm font-semibold text-gray-700">{label}</div>}
      {description && <div className="text-xs text-gray-600">{description}</div>}
    </div>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300 shadow-sm ${
        checked 
          ? aiPowered 
            ? 'bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg shadow-blue-500/30 animate-pulse' 
            : 'bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg shadow-blue-500/20'
          : 'bg-gray-200 hover:bg-gray-300'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white transition-all duration-300 shadow-sm ${
          checked ? 'translate-x-6 shadow-md' : 'translate-x-1'
        }`}
      />
      {aiPowered && checked && (
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 opacity-30 animate-ping" />
      )}
    </button>
  </div>
);

export const TimeInput = ({ className = '', ...props }) => (
  <input
    type="time"
    className={`px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-transparent focus:border-transparent focus:shadow-lg focus:shadow-blue-500/20 transition-all duration-300 text-gray-800 ${className}`}
    {...props}
  />
);

export const DateInput = ({ className = '', ...props }) => (
  <input
    type="date"
    className={`px-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-transparent focus:border-transparent focus:shadow-lg focus:shadow-blue-500/20 transition-all duration-300 text-gray-800 ${className}`}
    {...props}
  />
);