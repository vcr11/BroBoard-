
import React, { useState } from 'react';

const DashboardWidget = ({ widget, onMove, onResize, isDragging, onDragStart, onDragEnd }) => {
  const [isResizing] = useState(false);
  // Used for resize detection - keeping for future functionality

  const handleDragStart = (e) => {
    if (isResizing) return;
    onDragStart(widget.id);
    e.dataTransfer.setData('text/plain', widget.id);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain');
    if (draggedId !== widget.id) {
      onMove(draggedId, widget.id);
    }
    onDragEnd();
  };

  const renderWidgetContent = () => {
    switch (widget.type) {
      case 'tasks':
        return (
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Recent Tasks</h3>
            <div className="space-y-2">
              {widget.data?.slice(0, 3).map((task, idx) => (
                <div key={idx} className="bg-gray-700 p-2 rounded text-sm">
                  <span className="text-white">{task.title}</span>
                  <span className={`ml-2 px-2 py-1 rounded text-xs ${
                    task.status === 'completed' ? 'bg-green-600' : 'bg-yellow-600'
                  }`}>
                    {task.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      
      case 'expenses':
        return (
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Recent Expenses</h3>
            <div className="space-y-2">
              {widget.data?.slice(0, 3).map((expense, idx) => (
                <div key={idx} className="bg-gray-700 p-2 rounded text-sm">
                  <span className="text-white">{expense.description}</span>
                  <span className="ml-2 text-green-400">${expense.amount}</span>
                </div>
              ))}
            </div>
          </div>
        );
      
      case 'stats':
        return (
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Statistics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{widget.data?.completed || 0}</div>
                <div className="text-xs text-gray-400">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-400">{widget.data?.pending || 0}</div>
                <div className="text-xs text-gray-400">Pending</div>
              </div>
            </div>
          </div>
        );
      
      case 'quick-actions':
        return (
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 gap-2">
              <button className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded text-sm">
                + Add Task
              </button>
              <button className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded text-sm">
                + Add Expense
              </button>
              <button className="bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded text-sm">
                View Analytics
              </button>
            </div>
          </div>
        );
      
      default:
        return <div className="text-white">Unknown widget type</div>;
    }
  };

  return (
    <div
      draggable={!isResizing}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`bg-gray-800 rounded-lg p-4 border border-gray-700 transition-all duration-200 ${
        isDragging ? 'opacity-50 scale-95' : 'hover:border-gray-600'
      } ${widget.size === 'small' ? 'col-span-1' : widget.size === 'large' ? 'col-span-2' : 'col-span-1'}`}
      style={{ cursor: isResizing ? 'nw-resize' : 'move' }}
    >
      {/* Widget header with controls */}
      <div className="flex justify-between items-center mb-2">
        <div className="text-xs text-gray-400">
          {widget.type.charAt(0).toUpperCase() + widget.type.slice(1)}
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => onResize(widget.id, widget.size === 'small' ? 'large' : 'small')}
            className="text-gray-400 hover:text-white text-xs"
          >
            {widget.size === 'small' ? '⛶' : '⛷'}
          </button>
        </div>
      </div>
      
      {/* Widget content */}
      {renderWidgetContent()}
    </div>
  );
};

export default DashboardWidget;
