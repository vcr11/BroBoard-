import React, { useState, useEffect, useCallback } from 'react';
import config from '../config/config';
// Assuming you have an API utility setup like this:
// import api from '../utils/api'; // You'll need to create this or adapt to your existing API setup
// For demonstration purposes, we'll mock the API call structure within the component

// Mock debounce function if not available globally
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

function AITaskSuggestions({ userId, onTaskSelect, searchQuery = '', category = '' }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [error, setError] = useState(''); // Added error state

  // Mock API call
  const mockApiGet = async (url) => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));

    if (url.endsWith('/ai-analytics/predict/tasks/123') || url.endsWith('/ai-analytics/predict/tasks/456')) { // Mocking userId specific endpoint
      return {
        ok: true,
        json: async () => ({
          data: {
            completionRate: 0.8,
            pendingTasks: 2,
            // Add other relevant prediction data if needed
          }
        })
      };
    } else if (url.endsWith('/ai-analytics/comprehensive/month')) {
      return {
        ok: true,
        json: async () => ({
          data: {
            // Add comprehensive AI data if needed
          }
        })
      };
    } else if (url.endsWith('/api/ai-analytics/task-suggestions')) { // For the refactored generateTaskSuggestions
      return {
        data: {
          suggestions: [
            {
              title: 'Mock Task 1', description: 'This is a mock task', priority: 'high', estimatedTime: 30, aiReason: 'Mock reason', icon: '✨', category: 'cleaning'
            },
            {
              title: 'Mock Task 2', description: 'Another mock task', priority: 'medium', estimatedTime: 45, aiReason: 'Another mock reason', icon: '🧹', category: 'kitchen'
            }
          ]
        }
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };


  const generateFallbackSuggestions = useCallback(() => {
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

  // Refactored fetch function to align with the new debouncedFetchSuggestions and generateTaskSuggestions
  const fetchAISuggestions = useCallback(async (currentUserId) => {
    if (loading || !currentUserId) return;

    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('authToken');

      const [predictionResponse, comprehensiveResponse] = await Promise.all([
        mockApiGet(`${config.API_BASE_URL}/ai-analytics/predict/tasks/${currentUserId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        mockApiGet(`${config.API_BASE_URL}/ai-analytics/comprehensive/month`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const predictionData = predictionResponse.ok ? await predictionResponse.json() : null;
      const comprehensiveData = comprehensiveResponse.ok ? await comprehensiveResponse.json() : null;

      setSuggestions(generateTaskSuggestions(predictionData?.data, comprehensiveData?.data));
    } catch (err) {
      console.error('Error fetching AI task suggestions:', err);
      setError('Failed to fetch suggestions. Please try again.');
      setSuggestions(generateFallbackSuggestions());
    } finally {
      setLoading(false);
    }
  }, [loading, generateTaskSuggestions, generateFallbackSuggestions]); // Added dependencies

  const generateTaskSuggestions = useCallback((analyticsData) => {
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
  }, []);

  // This debounced function will handle the actual fetching and setting of suggestions
  const debouncedFetchSuggestions = useCallback(
    debounce(async () => {
      // This debounced function now directly uses the logic that was previously in fetchAISuggestions
      // It should call generateTaskSuggestions and set the state.
      if (loading) return; // Prevent re-fetching if already loading

      try {
        setLoading(true);
        setError(''); // Clear previous errors
        const token = localStorage.getItem('authToken');

        // Fetch both predictions and comprehensive AI data
        const [predictionResponse, comprehensiveResponse] = await Promise.all([
          mockApiGet(`${config.API_BASE_URL}/ai-analytics/predict/tasks/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          mockApiGet(`${config.API_BASE_URL}/ai-analytics/comprehensive/month`, {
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
    }, 500),
    [userId, generateTaskSuggestions, generateFallbackSuggestions, loading] // Added dependencies
  );


  // Effect to call the debounced fetch when userId changes or on initial mount
  useEffect(() => {
    if (userId) {
      debouncedFetchSuggestions();
    }
  }, [userId, debouncedFetchSuggestions]);

  // Handle search input changes and trigger debounced search
  const handleSearchInputChange = (e) => {
    setSearchInput(e.target.value);
    debouncedSearch(); // Call debounced search on input change
  };

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(() => {
      // This function will now be responsible for filtering the 'suggestions' state
      // and setting a new state variable like 'filteredSuggestions' if needed,
      // or directly using the searchInput and selectedCategory to filter 'suggestions' in the render.
      // For simplicity, we will filter directly in the render based on searchInput and selectedCategory.
      // If complex filtering logic or performance issues arise, introduce a 'filteredSuggestions' state.
    }, 300),
    [suggestions, searchInput, selectedCategory, category, searchQuery] // Added dependencies
  );

  // Call debounced search when searchInput changes
  useEffect(() => {
    debouncedSearch();
  }, [searchInput, debouncedSearch]);


  const handleCategorySelect = useCallback((categoryValue) => {
    setSelectedCategory(categoryValue === 'all' ? '' : categoryValue);
    // No need to call fetchAISuggestions here if we are filtering the existing suggestions
    // debouncedFetchSuggestions(); // Removed this line to avoid re-fetching when only filtering
  }, [fetchAISuggestions]); // Dependency added for completeness, though not strictly used for re-fetch


  // Filter suggestions based on category and search in the render part for simplicity.
  // If performance becomes an issue, this can be memoized with useMemo.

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
        <button onClick={debouncedFetchSuggestions} className="mt-2 px-3 py-1 bg-red-700 rounded text-sm hover:bg-red-800 transition-colors">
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

  // Filter suggestions based on searchInput and selectedCategory
  const currentFilteredSuggestions = suggestions.filter(suggestion => {
    const matchesCategory = selectedCategory === 'all' || !selectedCategory || suggestion.category === selectedCategory;
    const matchesSearch = !searchInput.trim() ||
      suggestion.title.toLowerCase().includes(searchInput.toLowerCase()) ||
      (suggestion.description && suggestion.description.toLowerCase().includes(searchInput.toLowerCase()));

    return matchesCategory && matchesSearch;
  });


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
            onChange={handleSearchInputChange}
            className="w-full bg-black bg-opacity-30 border border-purple-500 border-opacity-30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:border-purple-400 focus:outline-none"
          />
          <button
            onClick={() => debouncedSearch()} // Trigger search on button click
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
        {currentFilteredSuggestions.map((suggestion, index) => (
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
          onClick={debouncedFetchSuggestions}
          className="text-purple-300 hover:text-purple-100 text-sm underline"
        >
          🔄 Refresh AI Suggestions
        </button>
      </div>
    </div>
  );
}

export default AITaskSuggestions;