import React, { useState, useEffect, useCallback } from 'react';
import config from '../config/config';

function AITaskSuggestions({ userId, onTaskSelect }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAISuggestions = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');

      // Fetch both predictions and comprehensive AI data
      const [predictionResponse, comprehensiveResponse] = await Promise.all([
        fetch(`${config.API_BASE_URL}/ai-analytics/predict/tasks/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/month`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const predictionData = predictionResponse.ok ? await predictionResponse.json() : null;
      const comprehensiveData = comprehensiveResponse.ok ? await comprehensiveResponse.json() : null;

      setSuggestions(generateTaskSuggestions(predictionData?.data, comprehensiveData?.data));
    } catch (error) {
      console.error('Error fetching AI task suggestions:', error);
      setSuggestions(generateFallbackSuggestions());
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const generateTaskSuggestions = (analyticsData) => {
    const currentDay = new Date().getDay();
    const isWeekend = currentDay === 0 || currentDay === 6;

    const baseSuggestions = [
      {
        title: 'Clean Kitchen',
        description: 'Deep clean kitchen surfaces and appliances',
        priority: 'high',
        estimatedTime: 45,
        aiReason: 'High-priority task matching your cleaning performance history',
        icon: '🧽',
        category: 'cleaning',
        timingSuggestion: isWeekend ? 'Perfect for weekend deep cleaning' : 'Quick evening task'
      },
      {
        title: 'Organize Living Room',
        description: 'Tidy up and organize living room space',
        priority: 'medium',
        estimatedTime: 30,
        aiReason: 'Suggested based on your availability pattern',
        icon: '🛋️',
        category: 'organizing'
      },
      {
        title: 'Take Out Trash',
        description: 'Empty all trash bins and take to curb',
        priority: 'medium',
        estimatedTime: 15,
        aiReason: 'Regular maintenance task',
        icon: '🗑️',
        category: 'maintenance'
      },
      {
        title: 'Vacuum Common Areas',
        description: 'Vacuum living room, hallways, and shared spaces',
        priority: 'medium',
        estimatedTime: 25,
        aiReason: 'Maintain cleanliness of shared spaces',
        icon: '🧹',
        category: 'cleaning'
      },
      {
        title: 'Do Laundry',
        description: 'Wash, dry, and fold laundry',
        priority: 'low',
        estimatedTime: 60,
        aiReason: 'Essential household maintenance',
        icon: '👕',
        category: 'laundry'
      }
    ];

    // Enhance suggestions based on analytics data
    if (analyticsData) {
      const completionRate = analyticsData.taskStats?.completionRate || 0;

      if (completionRate < 0.7) {
        baseSuggestions.forEach(suggestion => {
          if (suggestion.priority === 'high') {
            suggestion.aiReason += ' (Focus on high-priority to improve completion rate)';
          }
        });
      }

      // Adjust suggestions based on current task load
      const pendingTasks = analyticsData.taskStats?.pendingTasks || 0;
      if (pendingTasks > 3) {
        baseSuggestions.forEach(suggestion => {
          if (suggestion.estimatedTime > 30) {
            suggestion.aiReason += ' (Consider breaking into smaller tasks)';
          }
        });
      }
    }

    return baseSuggestions;
  };

  const generateFallbackSuggestions = () => {
    return [
      {
        title: 'Quick Clean',
        description: 'Light cleaning and tidying up',
        priority: 'medium',
        estimatedTime: 30,
        aiReason: 'General maintenance task',
        icon: '🧹',
        category: 'cleaning'
      }
    ];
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