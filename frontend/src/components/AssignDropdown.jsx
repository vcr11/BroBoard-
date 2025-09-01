import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, UserPlus } from 'lucide-react';

const AssignDropdown = ({ task, groupMembers, onAssign, isAssigning }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAssign = (memberId) => {
    onAssign(task.id, memberId);
    setIsOpen(false);
  };

  const assignedMember = groupMembers.find(m => m.id === task.assigned_to);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isAssigning}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
          assignedMember 
            ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' 
            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-2 border-dashed border-slate-300'
        } ${isAssigning ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        {isAssigning ? (
          <div className="w-3 h-3 border border-slate-400 border-t-transparent rounded-full animate-spin" />
        ) : assignedMember ? (
          <>
            <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {assignedMember.name.charAt(0)}
            </div>
            <span>{assignedMember.name}</span>
          </>
        ) : (
          <>
            <User className="w-3 h-3" />
            <span>Unassigned</span>
          </>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 right-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden min-w-48"
          >
            <div className="p-2">
              <div className="text-xs font-medium text-slate-500 px-2 py-1 mb-1">Assign to:</div>
              {groupMembers.map((member) => (
                <button
                  key={member.id}
                  onClick={() => handleAssign(member.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50 rounded-md transition-colors ${
                    member.id === task.assigned_to ? 'bg-blue-50 text-blue-700' : 'text-slate-700'
                  }`}
                >
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium">
                    {member.name.charAt(0)}
                  </div>
                  <span className={member.id === task.assigned_to ? 'font-semibold' : ''}>{member.name}</span>
                </button>
              ))}
              {task.assigned_to && (
                <>
                  <div className="border-t border-slate-200 my-2" />
                  <button
                    onClick={() => handleAssign(null)}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-500 hover:bg-slate-50 rounded-md transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Unassign</span>
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AssignDropdown;