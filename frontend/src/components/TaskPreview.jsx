import React from 'react';
import { motion } from 'framer-motion';

const TaskPreview = ({ task, customFields }) => {
  if (!task.title && !task.description) return null;

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'from-red-500 to-pink-500';
      case 'medium': return 'from-yellow-500 to-orange-500';
      case 'low': return 'from-green-500 to-emerald-500';
      default: return 'from-gray-400 to-gray-500';
    }
  };

  const getRecurrenceIcon = (type) => {
    switch (type) {
      case 'weekly': return '📆';
      case 'biweekly': return '🗓️';
      case 'monthly': return '📊';
      default: return '📅';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Live Preview</h3>
        {task.recurrence?.type !== 'none' && (
          <div className="flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
            <span>{getRecurrenceIcon(task.recurrence.type)}</span>
            <span className="capitalize">{task.recurrence.type}</span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="text-lg font-semibold text-gray-800">
              {task.title || 'Task Title'}
            </h4>
            {task.description && (
              <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                {task.description}
              </p>
            )}
          </div>
          
          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${getPriorityColor(task.priority)} ml-3 mt-1`} />
        </div>

        <div className="flex items-center gap-4 text-xs text-gray-500">
          {task.dueDate && (
            <div className="flex items-center gap-1">
              <span>📅</span>
              <span>{new Date(task.dueDate).toLocaleDateString()}</span>
            </div>
          )}
          
          {task.dueTime && (
            <div className="flex items-center gap-1">
              <span>⏰</span>
              <span>{task.dueTime}</span>
            </div>
          )}
          
          <div className="flex items-center gap-1">
            <span>👤</span>
            <span>Auto-assigned</span>
          </div>
        </div>

        {customFields.length > 0 && (
          <div className="pt-3 border-t border-gray-100">
            <div className="grid grid-cols-2 gap-2">
              {customFields.slice(0, 4).map((field, index) => (
                <div key={index} className="text-xs">
                  <span className="text-gray-500">{field.name}:</span>
                  <span className="text-gray-700 ml-1">{field.value || 'Not set'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default TaskPreview;