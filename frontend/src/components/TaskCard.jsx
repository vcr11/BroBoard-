import React, { memo, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';

const TaskCard = memo(({ task, onStatusUpdate, isUpdating, showActions = true }) => {
  const getStatusColor = useCallback((status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'in_progress':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'pending':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  }, []);

  const getPriorityColor = useCallback((priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'medium':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'low':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    }
  }, []);

  const formatDate = useCallback((dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }, []);

  const statusColorClass = useMemo(() => getStatusColor(task.status), [getStatusColor, task.status]);
  const priorityColorClass = useMemo(() => getPriorityColor(task.priority), [getPriorityColor, task.priority]);
  const formattedDate = useMemo(() => formatDate(task.due_date), [formatDate, task.due_date]);

  const cardVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      animate="animate"
      className="bg-gradient-to-r from-gray-800 to-gray-750 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-700/50 hover:border-gray-600/50"
    >
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-semibold text-white group-hover:text-green-400 transition-colors">
          {task.title}
        </h3>
        <div className="flex gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${priorityColorClass}`}>
            {task.priority?.toUpperCase() || 'MEDIUM'}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusColorClass}`}>
            {task.status?.replace('_', ' ').toUpperCase() || 'PENDING'}
          </span>
        </div>
      </div>

      <p className="text-gray-300 text-sm mb-4 line-clamp-3">{task.description}</p>

      <div className="flex justify-between items-center mb-4">
        {task.assigned_to_name && (
          <div className="text-sm text-gray-400">
            Assigned to: <span className="text-white font-medium">{task.assigned_to_name}</span>
          </div>
        )}
        {task.due_date && (
          <div className="text-sm text-gray-400">
            Due: <span className="text-white">{formattedDate}</span>
          </div>
        )}
      </div>

      {showActions && (
        <div className="flex gap-2 flex-wrap">
          {task.status !== 'pending' && (
            <button
              onClick={() => onStatusUpdate(task.id, 'pending')}
              disabled={isUpdating === task.id}
              className="px-4 py-2 bg-gray-600/50 hover:bg-gray-600 text-white text-sm rounded-lg disabled:opacity-50 transition-all duration-200"
            >
              Mark Pending
            </button>
          )}
          {task.status !== 'in_progress' && (
            <button
              onClick={() => onStatusUpdate(task.id, 'in_progress')}
              disabled={isUpdating === task.id}
              className="px-4 py-2 bg-yellow-600/50 hover:bg-yellow-600 text-white text-sm rounded-lg disabled:opacity-50 transition-all duration-200"
            >
              Start Task
            </button>
          )}
          {task.status !== 'completed' && (
            <button
              onClick={() => onStatusUpdate(task.id, 'completed')}
              disabled={isUpdating === task.id}
              className="px-4 py-2 bg-green-600/50 hover:bg-green-600 text-white text-sm rounded-lg disabled:opacity-50 transition-all duration-200"
            >
              Complete
            </button>
          )}
        </div>
      )}

      {isUpdating === task.id && (
        <div className="mt-3 text-blue-400 text-sm flex items-center gap-2">
          <div className="animate-spin h-4 w-4 border-2 border-blue-400 border-t-transparent rounded-full"></div>
          Updating status...
        </div>
      )}
    </motion.div>
  );
});

export default TaskCard;