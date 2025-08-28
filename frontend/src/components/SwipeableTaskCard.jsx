
import React, { useState, useRef } from 'react';
import { taskAPI } from '../api/api';

const SwipeableTaskCard = ({ task, onTaskUpdate }) => {
  const [startX, setStartX] = useState(0);
  const [currentX, setCurrentX] = useState(0);
  const [isSwipping, setIsSwipping] = useState(false);
  const cardRef = useRef(null);

  const handleTouchStart = (e) => {
    setStartX(e.touches[0].clientX);
    setIsSwipping(true);
  };

  const handleTouchMove = (e) => {
    if (!isSwipping) return;
    setCurrentX(e.touches[0].clientX);
  };

  const handleTouchEnd = async () => {
    if (!isSwipping) return;
    
    const deltaX = currentX - startX;
    const threshold = 100;

    if (Math.abs(deltaX) > threshold) {
      if (deltaX > 0 && task.status !== 'completed') {
        // Swipe right to complete
        await handleStatusUpdate('completed');
      } else if (deltaX < 0 && task.status === 'completed') {
        // Swipe left to mark as pending
        await handleStatusUpdate('pending');
      }
    }

    // Reset
    setIsSwipping(false);
    setStartX(0);
    setCurrentX(0);
    if (cardRef.current) {
      cardRef.current.style.transform = 'translateX(0px)';
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    try {
      await taskAPI.updateTaskStatus(task.id, newStatus);
      onTaskUpdate();
    } catch (error) {
      console.error('Error updating task status:', error);
    }
  };

  const getSwipeTransform = () => {
    if (!isSwipping) return 'translateX(0px)';
    const deltaX = currentX - startX;
    return `translateX(${deltaX}px)`;
  };

  const getSwipeBackground = () => {
    if (!isSwipping) return '';
    const deltaX = currentX - startX;
    if (deltaX > 100) return 'bg-green-500';
    if (deltaX < -100) return 'bg-red-500';
    return '';
  };

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Swipe background indicators */}
      <div className={`absolute inset-0 flex items-center justify-between px-4 ${getSwipeBackground()}`}>
        <span className="text-white font-semibold">✓ Complete</span>
        <span className="text-white font-semibold">✗ Undo</span>
      </div>
      
      {/* Task card */}
      <div
        ref={cardRef}
        className="bg-gray-800 p-4 border border-gray-700 transition-transform duration-200"
        style={{ transform: getSwipeTransform() }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white">{task.title}</h3>
            <p className="text-gray-300 text-sm">{task.description}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className={`px-2 py-1 rounded text-xs ${
                task.priority === 'high' ? 'bg-red-600' :
                task.priority === 'medium' ? 'bg-yellow-600' : 'bg-green-600'
              }`}>
                {task.priority}
              </span>
              <span className={`px-2 py-1 rounded text-xs ${
                task.status === 'completed' ? 'bg-green-600' :
                task.status === 'in_progress' ? 'bg-blue-600' : 'bg-gray-600'
              }`}>
                {task.status}
              </span>
            </div>
          </div>
          
          {/* Desktop action buttons */}
          <div className="hidden md:flex gap-2">
            {task.status !== 'completed' && (
              <button
                onClick={() => handleStatusUpdate('completed')}
                className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
              >
                Complete
              </button>
            )}
            {task.status === 'completed' && (
              <button
                onClick={() => handleStatusUpdate('pending')}
                className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm"
              >
                Undo
              </button>
            )}
          </div>
        </div>
        
        {/* Mobile swipe hint */}
        <div className="md:hidden text-xs text-gray-500 mt-2 text-center">
          ← Swipe to complete/undo →
        </div>
      </div>
    </div>
  );
};

export default SwipeableTaskCard;
