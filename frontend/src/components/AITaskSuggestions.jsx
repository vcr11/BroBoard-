import React, { useState, useEffect, useCallback } from 'react';
import config from '../config/config';

function AITaskSuggestions({ userId, onTaskSelect, searchQuery = '', category = '' }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [error, setError] = useState(''); // Added error state

  const fetchAISuggestions = useCallback(async () => {
    if (loading) return; // Prevent re-fetching if already loading

    try {
      setLoading(true);
      setError(''); // Clear previous errors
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
    } catch (err) {
      console.error('Error fetching AI task suggestions:', err);
      setError('Failed to fetch suggestions. Please try again.');
      setSuggestions(generateFallbackSuggestions()); // Fallback on error
    } finally {
      setLoading(false);
    }
  }, [userId, generateTaskSuggestions]); // Added generateTaskSuggestions to dependency array

  const generateTaskSuggestions = useCallback((analyticsData) => { // Made this function useCallback
    const currentDay = new Date().getDay();
    const isWeekend = currentDay === 0 || currentDay === 6;

    const allTasks = [
      // Kitchen Tasks
      {
        title: 'Clean Kitchen',
        description: 'Deep clean kitchen surfaces and appliances',
        priority: 'high',
        estimatedTime: 45,
        aiReason: 'High-priority task matching your cleaning performance history',
        icon: '🧽',
        category: 'kitchen',
        keywords: ['kitchen', 'clean', 'cooking', 'dishes', 'counters'],
        timingSuggestion: isWeekend ? 'Perfect for weekend deep cleaning' : 'Quick evening task'
      },
      {
        title: 'Wash Dishes',
        description: 'Clean all dirty dishes, pots, and utensils',
        priority: 'high',
        estimatedTime: 20,
        aiReason: 'Essential kitchen maintenance',
        icon: '🍽️',
        category: 'kitchen',
        keywords: ['dishes', 'kitchen', 'wash', 'plates', 'utensils']
      },
      {
        title: 'Organize Kitchen Cabinets',
        description: 'Reorganize and declutter kitchen storage',
        priority: 'medium',
        estimatedTime: 35,
        aiReason: 'Improve kitchen efficiency',
        icon: '🗄️',
        category: 'kitchen',
        keywords: ['kitchen', 'organize', 'cabinets', 'storage', 'pantry']
      },
      {
        title: 'Clean Refrigerator',
        description: 'Clean out and organize fridge contents',
        priority: 'medium',
        estimatedTime: 30,
        aiReason: 'Weekly fridge maintenance recommended',
        icon: '🧊',
        category: 'kitchen',
        keywords: ['fridge', 'refrigerator', 'kitchen', 'food', 'clean']
      },

      // Bathroom Tasks
      {
        title: 'Clean Bathroom',
        description: 'Deep clean toilet, shower, and sink',
        priority: 'high',
        estimatedTime: 40,
        aiReason: 'Essential hygiene maintenance',
        icon: '🚿',
        category: 'bathroom',
        keywords: ['bathroom', 'toilet', 'shower', 'sink', 'clean']
      },
      {
        title: 'Restock Bathroom Supplies',
        description: 'Check and refill toilet paper, soap, towels',
        priority: 'low',
        estimatedTime: 10,
        aiReason: 'Regular supply maintenance',
        icon: '🧻',
        category: 'bathroom',
        keywords: ['bathroom', 'supplies', 'toilet paper', 'soap', 'towels']
      },

      // Living Room Tasks
      {
        title: 'Organize Living Room',
        description: 'Tidy up and organize living room space',
        priority: 'medium',
        estimatedTime: 30,
        aiReason: 'Suggested based on your availability pattern',
        icon: '🛋️',
        category: 'living',
        keywords: ['living room', 'organize', 'tidy', 'furniture', 'decor']
      },
      {
        title: 'Vacuum Living Areas',
        description: 'Vacuum living room, hallways, and shared spaces',
        priority: 'medium',
        estimatedTime: 25,
        aiReason: 'Maintain cleanliness of shared spaces',
        icon: '🧹',
        category: 'cleaning',
        keywords: ['vacuum', 'living room', 'hallway', 'carpet', 'floor']
      },

      // Bedroom Tasks
      {
        title: 'Make Beds',
        description: 'Make all beds and organize bedrooms',
        priority: 'low',
        estimatedTime: 15,
        aiReason: 'Daily bedroom maintenance',
        icon: '🛏️',
        category: 'bedroom',
        keywords: ['bed', 'bedroom', 'sheets', 'pillows', 'tidy']
      },
      {
        title: 'Organize Closets',
        description: 'Sort and organize bedroom closets',
        priority: 'low',
        estimatedTime: 45,
        aiReason: 'Seasonal organization recommended',
        icon: '👔',
        category: 'bedroom',
        keywords: ['closet', 'clothes', 'organize', 'bedroom', 'wardrobe']
      },

      // General Cleaning
      {
        title: 'Take Out Trash',
        description: 'Empty all trash bins and take to curb',
        priority: 'medium',
        estimatedTime: 15,
        aiReason: 'Regular maintenance task',
        icon: '🗑️',
        category: 'maintenance',
        keywords: ['trash', 'garbage', 'bins', 'waste', 'recycle']
      },
      {
        title: 'Do Laundry',
        description: 'Wash, dry, and fold laundry',
        priority: 'medium',
        estimatedTime: 60,
        aiReason: 'Essential household maintenance',
        icon: '👕',
        category: 'laundry',
        keywords: ['laundry', 'wash', 'clothes', 'fold', 'dryer']
      },
      {
        title: 'Dust Furniture',
        description: 'Dust all furniture and surfaces',
        priority: 'low',
        estimatedTime: 25,
        aiReason: 'Weekly dusting maintains air quality',
        icon: '🪶',
        category: 'cleaning',
        keywords: ['dust', 'furniture', 'surfaces', 'clean', 'polish']
      },

      // Outdoor/Maintenance
      {
        title: 'Water Plants',
        description: 'Water all indoor and outdoor plants',
        priority: 'medium',
        estimatedTime: 15,
        aiReason: 'Regular plant care needed',
        icon: '🪴',
        category: 'maintenance',
        keywords: ['plants', 'water', 'garden', 'indoor', 'outdoor']
      },
      {
        title: 'Check Mail',
        description: 'Collect and sort mail and packages',
        priority: 'low',
        estimatedTime: 5,
        aiReason: 'Daily mail check recommended',
        icon: '📬',
        category: 'maintenance',
        keywords: ['mail', 'packages', 'post', 'letters', 'delivery']
      }
    ];

    // Filter tasks based on search query and category
    let filteredTasks = allTasks;

    const query = (searchQuery || searchInput).toLowerCase();
    const cat = selectedCategory || category;

    if (query) {
      filteredTasks = allTasks.filter(task =>
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        task.keywords.some(keyword => keyword.includes(query)) ||
        task.category.toLowerCase().includes(query)
      );
    }

    if (cat && cat !== 'all') {
      filteredTasks = filteredTasks.filter(task => task.category === cat);
    }

    // If no matches, return a subset of general tasks
    if (filteredTasks.length === 0) {
      filteredTasks = allTasks.slice(0, 5);
    } else if (filteredTasks.length > 8) {
      // Limit to 8 suggestions to avoid overwhelming the UI
      filteredTasks = filteredTasks.slice(0, 8);
    }

    const baseSuggestions = filteredTasks;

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
  }, []); // Empty dependency array as it doesn't depend on external states/props within its own scope

  const generateFallbackSuggestions = useCallback(() => { // Made this function useCallback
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
  }, []);

  useEffect(() => {
    if (userId) {
      fetchAISuggestions();
    }
  }, [userId, fetchAISuggestions]);

  const handleSearch = useCallback((query) => { // Made this function useCallback
    setSearchInput(query);
    fetchAISuggestions();
  }, [fetchAISuggestions]);

  const handleCategorySelect = useCallback((categoryValue) => { // Added for category selection
    setSelectedCategory(categoryValue === 'all' ? '' : categoryValue);
    fetchAISuggestions();
  }, [fetchAISuggestions]);

  const filteredSuggestions = useCallback(() => {
    if (!suggestions.length) return [];

    return suggestions.filter(suggestion => {
      const matchesSearch = !searchInput ||
        suggestion.title.toLowerCase().includes(searchInput.toLowerCase()) ||
        suggestion.description.toLowerCase().includes(searchInput.toLowerCase());

      const matchesCategory = category === 'all' ||
        suggestion.category === category ||
        suggestion.tags?.includes(category);

      return matchesSearch && matchesCategory;
    });
  }, [suggestions, searchInput, category, searchQuery, selectedCategory]);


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

  if (error) {
    return (
      <div className="bg-red-900 text-white rounded-lg p-4">
        <p>{error}</p>
        <button onClick={fetchAISuggestions} className="mt-2 px-3 py-1 bg-red-700 rounded text-sm hover:bg-red-800 transition-colors">
          Retry
        </button>
      </div>
    );
  }


  const categories = [
    { value: 'all', label: 'All Categories', icon: '📋' },
    { value: 'kitchen', label: 'Kitchen', icon: '🍳' },
    { value: 'bathroom', label: 'Bathroom', icon: '🚿' },
    { value: 'living', label: 'Living Room', icon: '🛋️' },
    { value: 'bedroom', label: 'Bedroom', icon: '🛏️' },
    { value: 'cleaning', label: 'Cleaning', icon: '🧹' },
    { value: 'laundry', label: 'Laundry', icon: '👕' },
    { value: 'maintenance', label: 'Maintenance', icon: '🔧' }
  ];

  return (
    <div className="bg-gradient-to-r from-purple-900 to-blue-900 rounded-lg p-6">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center">
        🤖 AI Task Suggestions
      </h3>

      {/* Search and Filter Controls */}
      <div className="mb-4 space-y-3">
        <div className="relative">
          <input
            type="text"
            placeholder="Search for tasks... (e.g., 'kitchen', 'bathroom', 'clean')"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch(searchInput)}
            className="w-full bg-black bg-opacity-30 border border-purple-500 border-opacity-30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:border-purple-400 focus:outline-none"
          />
          <button
            onClick={() => handleSearch(searchInput)}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-purple-300 hover:text-purple-100"
          >
            🔍
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => handleCategorySelect(cat.value)}
              className={`px-3 py-1 rounded-full text-xs transition-colors ${
                selectedCategory === (cat.value === 'all' ? '' : cat.value)
                  ? 'bg-purple-600 text-white'
                  : 'bg-black bg-opacity-30 text-purple-200 hover:bg-purple-800'
              }`}
            >
              {cat.icon} {cat.label}
            </button>
          ))}
        </div>
      </div>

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