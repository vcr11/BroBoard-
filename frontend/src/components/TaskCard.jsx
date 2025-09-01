import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MoreHorizontal, Calendar, User } from 'lucide-react';
import AssignDropdown from './AssignDropdown';

const TaskCard = ({ task, user, groupMembers, onStatusUpdate, onAssign, onDelete, cycleStatus, updatingStatus, viewMode = 'card', isAssigning }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  const canEdit = task.created_by === user.id || task.assigned_to === user.id;
  const canDelete = task.created_by === user.id;

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700 border-red-200';
      case 'medium': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'low': return 'bg-slate-100 text-slate-700 border-slate-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusColor = (status) => {
    const normalizedStatus = status === 'todo' ? 'pending' : 
                           status === 'inprogress' ? 'in_progress' : 
                           status === 'done' ? 'completed' : status;
    switch (normalizedStatus) {
      case 'completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'in_progress': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'pending': return 'bg-slate-100 text-slate-700 border-slate-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusLabel = (status) => {
    const normalizedStatus = status === 'todo' ? 'pending' : 
                           status === 'inprogress' ? 'in_progress' : 
                           status === 'done' ? 'completed' : status;
    switch (normalizedStatus) {
      case 'completed': return 'Done';
      case 'in_progress': return 'In Progress';
      case 'pending': return 'To Do';
      default: return 'To Do';
    }
  };

  const isOverdue = task.due_date && new Date(task.due_date) < new Date();
  const assignedMember = groupMembers.find(m => m.id === task.assigned_to);

  const handleStatusClick = () => {
    if (canEdit && updatingStatus !== task.id) {
      const newStatus = cycleStatus(task.status);
      onStatusUpdate(task.id, newStatus);
    }
  };

  if (viewMode === 'list') {
    return (
      <div className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
        <div className="flex items-center gap-4 flex-1">
          <button
            onClick={handleStatusClick}
            disabled={!canEdit || updatingStatus === task.id}
            className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer hover:opacity-80 transition-opacity ${getStatusColor(task.status)}`}
          >
            {updatingStatus === task.id ? '...' : getStatusLabel(task.status)}
          </button>
          
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900">{task.title}</h3>
            {task.description && (
              <p className="text-sm text-slate-600 truncate">{task.description}</p>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
              {task.priority || 'medium'}
            </span>
            
            {task.due_date && (
              <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${
                isOverdue ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'
              }`}>
                <Calendar className="w-3 h-3" />
                {new Date(task.due_date).toLocaleDateString()}
              </span>
            )}
            
            <AssignDropdown
              task={task}
              groupMembers={groupMembers}
              onAssign={onAssign}
              isAssigning={isAssigning === task.id}
            />
          </div>
        </div>
        
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 hover:bg-slate-200 rounded transition-colors"
          >
            <MoreHorizontal className="w-4 h-4 text-slate-600" />
          </button>
          
          {showMenu && (
            <div className="absolute right-0 top-8 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-10 min-w-32">
              <button className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50">Edit</button>
              {!task.assigned_to && (
                <button className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50">Assign</button>
              )}
              {canDelete && (
                <button 
                  onClick={() => { onDelete(task.id); setShowMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md transition-all duration-200 cursor-pointer"
    >
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold text-slate-900 text-sm leading-tight">{task.title}</h3>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 hover:bg-slate-100 rounded transition-colors"
          >
            <MoreHorizontal className="w-4 h-4 text-slate-400" />
          </button>
          
          {showMenu && (
            <div className="absolute right-0 top-8 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-10 min-w-32">
              <button className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50">Edit</button>
              {!task.assigned_to && (
                <button className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50">Assign</button>
              )}
              {canDelete && (
                <button 
                  onClick={() => { onDelete(task.id); setShowMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      
      {task.description && (
        <p className="text-sm text-slate-600 mb-3 line-clamp-2">{task.description}</p>
      )}
      
      <div className="flex flex-wrap gap-2 mb-3">
        <button
          onClick={handleStatusClick}
          disabled={!canEdit || updatingStatus === task.id}
          className={`px-2 py-1 rounded-full text-xs font-medium border cursor-pointer hover:opacity-80 transition-opacity ${getStatusColor(task.status)}`}
        >
          {updatingStatus === task.id ? '...' : getStatusLabel(task.status)}
        </button>
        
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
          {task.priority || 'medium'}
        </span>
        
        {task.due_date && (
          <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${
            isOverdue ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'
          }`}>
            <Calendar className="w-3 h-3" />
            {new Date(task.due_date).toLocaleDateString()}
          </span>
        )}
      </div>
      
      <div className="flex items-center justify-between">
        <AssignDropdown
          task={task}
          groupMembers={groupMembers}
          onAssign={onAssign}
          isAssigning={isAssigning === task.id}
        />
        
        <span className="text-xs text-slate-400">
          {new Date(task.created_at).toLocaleDateString()}
        </span>
      </div>
    </motion.div>
  );
};

export default TaskCard;