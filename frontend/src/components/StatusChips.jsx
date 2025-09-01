import React, { useState } from 'react';
import { motion } from 'framer-motion';

const StatusChips = ({ taskId, currentStatus, onStatusChange }) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [optimisticStatus, setOptimisticStatus] = useState(currentStatus);

  const statuses = [
    { value: 'todo', label: 'To-do', color: 'bg-gray-100 text-gray-700 border-gray-200' },
    { value: 'inprogress', label: 'In Progress', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    { value: 'done', label: 'Done', color: 'bg-green-100 text-green-700 border-green-200' }
  ];

  const handleStatusChange = async (newStatus) => {
    if (newStatus === optimisticStatus || isUpdating) return;

    const previousStatus = optimisticStatus;
    setOptimisticStatus(newStatus);
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      onStatusChange?.(newStatus);
    } catch (error) {
      // Revert optimistic update
      setOptimisticStatus(previousStatus);
      console.error('Failed to update task status:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex bg-gray-50 rounded-lg p-1 w-fit">
      {statuses.map((status) => (
        <motion.button
          key={status.value}
          onClick={() => handleStatusChange(status.value)}
          disabled={isUpdating}
          className={`
            px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200
            ${optimisticStatus === status.value 
              ? status.color + ' shadow-sm' 
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
            }
            ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
          whileHover={!isUpdating ? { scale: 1.02 } : {}}
          whileTap={!isUpdating ? { scale: 0.98 } : {}}
        >
          {status.label}
        </motion.button>
      ))}
    </div>
  );
};

export default StatusChips;