import React, { useState, useEffect } from 'react';
import { Bot, Zap, Users, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

const AISuggestions = ({ groupCode }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [unassignedCount, setUnassignedCount] = useState(0);

  useEffect(() => {
    fetchSuggestions();
  }, [groupCode]);

  const fetchSuggestions = async () => {
    try {
      const response = await fetch('/api/tasks', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      
      if (data.success) {
        const unassigned = data.tasks.filter(task => !task.assigned_to && task.status === 'todo');
        setUnassignedCount(unassigned.length);
        
        if (unassigned.length > 0) {
          setSuggestions([
            {
              id: 'auto-assign',
              type: 'action',
              title: 'Auto-assign tasks',
              description: `${unassigned.length} unassigned tasks need attention`,
              icon: Bot,
              action: 'auto-assign'
            }
          ]);
        } else {
          setSuggestions([]);
        }
      }
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
    }
  };

  const handleAutoAssign = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auto-assign/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Refresh suggestions after assignment
        fetchSuggestions();
        
        // Show success message
        const { assigned, unassigned } = data.summary;
        alert(`Auto-assignment complete!\n${assigned} tasks assigned\n${unassigned} tasks remain unassigned`);
      }
    } catch (error) {
      console.error('Auto-assign failed:', error);
      alert('Failed to auto-assign tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    if (suggestion.action === 'auto-assign') {
      handleAutoAssign();
    }
  };

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 border border-blue-100">
      <div className="flex items-center gap-2 mb-3">
        <Bot className="w-5 h-5 text-blue-600" />
        <h3 className="font-semibold text-gray-900">AI Suggestions</h3>
      </div>
      
      <div className="space-y-2">
        {suggestions.map((suggestion) => (
          <motion.button
            key={suggestion.id}
            onClick={() => handleSuggestionClick(suggestion)}
            disabled={isLoading}
            className="w-full text-left p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all duration-200 disabled:opacity-50"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <suggestion.icon className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-gray-900">{suggestion.title}</div>
                <div className="text-sm text-gray-600">{suggestion.description}</div>
              </div>
              {isLoading && suggestion.action === 'auto-assign' && (
                <div className="animate-spin">
                  <Zap className="w-4 h-4 text-blue-600" />
                </div>
              )}
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default AISuggestions;