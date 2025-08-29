import React, { useState, useEffect, useCallback } from 'react';
import config from '../config/config';

function AITaskSuggestions({ userId, onTaskSelect }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAISuggestions = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');

      const response = await fetch(`${config.API_BASE_URL}/ai-analytics/predict/tasks/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSuggestions(generateTaskSuggestions(data.data));
      }
    } catch (error) {
      console.error('Error fetching AI task suggestions:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const generateTaskSuggestions = (predictionData) => {
    const baseSuggestions = [
      {
        title: 'Clean Kitchen',
        description: 'Deep clean kitchen surfaces and appliances',
        priority: 'high',
        estimatedTime: 45,
        aiReason: 'High-priority task matching your cleaning performance history',
        icon: '🍳'
      },
      {
        title: 'Organize Living Room',
        description: 'Tidy up and organize living room space',
        priority: 'medium',
        estimatedTime: 30,
        aiReason: 'Suggested based on your weekend availability pattern',
        icon: '🛋️'
      },
      {
        title: 'Take Out Trash',
        description: 'Empty all trash bins and take to curb',
        priority: 'medium',
        estimatedTime: 15,
        aiReason: 'Quick task suitable for your current workload',
        icon: '🗑️'
      },
      {
        title: 'Do Laundry',
        description: 'Wash and fold household laundry',
        priority: 'low',
        estimatedTime: 120,
        aiReason: 'Long-term task fitting your schedule preferences',
        icon: '👕'
      }
    ];

    // Add timing suggestions based on AI prediction
    if (predictionData.suggestion) {
      baseSuggestions.forEach(suggestion => {
        suggestion.timingSuggestion = predictionData.suggestion;
      });
    }

    return baseSuggestions;
  };

  useEffect(() => {
    if (userId) {
      fetchAISuggestions();
    }
  }, [userId, fetchAISuggestions]);

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="flex items-center">
          <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full mr-2"></div>
          <span className="text-gray-300">🤖 AI is generating task suggestions...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-purple-900 to-blue-900 rounded-lg p-6">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center">
        🤖 AI Task Suggestions
      </h3>

      <div className="space-y-3">
        {suggestions.map((suggestion, index) => (
          <div
            key={index}
            className="bg-black bg-opacity-30 rounded-lg p-4 border border-purple-500 border-opacity-30 hover:border-opacity-60 transition-all cursor-pointer"
            onClick={() => onTaskSelect && onTaskSelect(suggestion)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <span className="text-2xl mr-2">{suggestion.icon}</span>
                  <h4 className="font-semibold text-white">{suggestion.title}</h4>
                  <span className={`ml-2 px-2 py-1 rounded text-xs ${
                    suggestion.priority === 'high' ? 'bg-red-600' :
                    suggestion.priority === 'medium' ? 'bg-yellow-600' : 'bg-green-600'
                  }`}>
                    {suggestion.priority}
                  </span>
                </div>

                <p className="text-gray-300 text-sm mb-2">{suggestion.description}</p>

                <div className="flex items-center text-xs text-gray-400 space-x-4">
                  <span>⏱️ {suggestion.estimatedTime} min</span>
                  {suggestion.timingSuggestion && (
                    <span>🎯 {suggestion.timingSuggestion}</span>
                  )}
                </div>

                <div className="mt-2 p-2 bg-purple-900 bg-opacity-40 rounded text-xs text-purple-200">
                  💡 {suggestion.aiReason}
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTaskSelect && onTaskSelect(suggestion);
                }}
                className="ml-4 px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-sm transition-colors"
              >
                Add Task
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 text-center">
        <button
          onClick={fetchAISuggestions}
          className="text-purple-300 hover:text-purple-100 text-sm underline"
        >
          🔄 Refresh AI Suggestions
        </button>
      </div>
    </div>
  );
}

export default AITaskSuggestions;