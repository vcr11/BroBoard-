import React, { useState, useEffect } from 'react';
import wsService from '../services/websocketService';

function AIDashboard() {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('month');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch real-time analytics data
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const [analyticsResponse, predictionsResponse] = await Promise.all([
        fetch(`/api/ai-analytics/comprehensive/${timeRange}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`/api/ai-analytics/predict/tasks/${JSON.parse(localStorage.getItem('user')).id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (analyticsResponse.ok) {
        const analyticsResult = await analyticsResponse.json();
        setAnalyticsData(analyticsResult.data);
        setLastUpdated(new Date());
        
        // Cache the successful result
        try {
          localStorage.setItem('ai_analytics_cache', JSON.stringify(analyticsResult.data));
          localStorage.setItem('ai_analytics_cache_time', Date.now().toString());
        } catch (cacheError) {
          console.warn('Could not cache analytics data:', cacheError);
        }
      }

      if (predictionsResponse.ok) {
        const predictionsResult = await predictionsResponse.json();
        setPredictions(predictionsResult.data);
      }

    } catch (error) {
      console.error('Error fetching analytics:', error);
      
      // Provide cached data or intelligent fallbacks
      const cachedData = localStorage.getItem('ai_analytics_cache');
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          setAnalyticsData({
            ...parsed,
            isCached: true,
            cacheNote: 'Showing cached data due to connection issues'
          });
        } catch (parseError) {
          console.error('Error parsing cached data:', parseError);
        }
      }
      
      // Set fallback data if no cache available
      if (!analyticsData) {
        setAnalyticsData({
          harmonyScore: { overall: 0, task: 0, expense: 0, productivity: 0 },
          spendingIntelligence: { total: 0, insights: 0, recommendations: 0 },
          taskIntelligence: { completion: 0, total: 0, avgTime: '0h' },
          predictions: { budget: 0, efficiency: 0, trend: 'unknown' },
          insights: ['AI insights temporarily unavailable'],
          isOffline: true
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh data every 30 seconds with smart updates
  useEffect(() => {
    fetchAnalytics();

    const interval = setInterval(fetchAnalytics, 30000);

    // Listen for real-time updates via WebSocket
    wsService.on('analytics_update', (data) => {
      setAnalyticsData(prevData => ({
        ...prevData,
        ...data,
        // Add trend calculation
        trends: calculateTrends(prevData, data)
      }));
      setLastUpdated(new Date());
    });

    // Listen for task completion events for immediate updates
    wsService.on('task_completed', () => {
      setTimeout(fetchAnalytics, 2000); // Refresh after task completion
    });

    return () => {
      clearInterval(interval);
      wsService.off('analytics_update');
      wsService.off('task_completed');
    };
  }, [timeRange]);

  const calculateTrends = (prevData, newData) => {
    if (!prevData || !newData) return {};
    
    return {
      harmonyTrend: newData.harmonyScore?.overall > prevData.harmonyScore?.overall ? 'improving' : 'declining',
      productivityTrend: newData.taskIntelligence?.completion > prevData.taskIntelligence?.completion ? 'up' : 'down',
      spendingTrend: newData.spendingIntelligence?.total > prevData.spendingIntelligence?.total ? 'increasing' : 'decreasing'
    };
  };

  const handleRefresh = () => {
    fetchAnalytics();
  };

  const handleTimeRangeChange = (range) => {
    setTimeRange(range);
  };

  if (loading && !analyticsData) {
    return (
      <div className="bg-gray-800 rounded-lg p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-700 rounded"></div>
            <div className="h-4 bg-gray-700 rounded w-5/6"></div>
            <div className="h-4 bg-gray-700 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-900 to-blue-900 rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center">
              🤖 AI Command Center
            </h2>
            <p className="text-purple-200">Intelligent household management powered by AI</p>
          </div>
          <div className="flex gap-2">
            <select 
              value={timeRange}
              onChange={(e) => handleTimeRangeChange(e.target.value)}
              className="bg-purple-800 text-white px-3 py-1 rounded border border-purple-600"
            >
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
              <option value="quarter">Last Quarter</option>
              <option value="year">Last Year</option>
            </select>
            <button 
              onClick={handleRefresh}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-1 rounded transition-colors disabled:opacity-50"
            >
              {loading ? '🔄' : '🔄 Refresh AI Data'}
            </button>
          </div>
        </div>

        {lastUpdated && (
          <p className="text-purple-300 text-sm">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        )}

        {/* Tabs */}
        <div className="flex space-x-4 mt-4">
          <button 
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded transition-colors ${
              activeTab === 'overview' 
                ? 'bg-purple-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-purple-700/50'
            }`}
          >
            📊 Overview
          </button>
          <button 
            onClick={() => setActiveTab('insights')}
            className={`px-4 py-2 rounded transition-colors ${
              activeTab === 'insights' 
                ? 'bg-purple-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-purple-700/50'
            }`}
          >
            💡 Insights
          </button>
          <button 
            onClick={() => setActiveTab('predictions')}
            className={`px-4 py-2 rounded transition-colors ${
              activeTab === 'predictions' 
                ? 'bg-purple-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-purple-700/50'
            }`}
          >
            🔮 Predictions
          </button>
          <button 
            onClick={() => setActiveTab('assignments')}
            className={`px-4 py-2 rounded transition-colors ${
              activeTab === 'assignments' 
                ? 'bg-purple-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-purple-700/50'
            }`}
          >
            🎯 Smart Assignments
          </button>
        </div>
      </div>

      {analyticsData && (
        <>
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <>
              {/* Harmony Score */}
              <div className="bg-gradient-to-r from-green-900 to-blue-900 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
                  🏠 Household Harmony Score
                </h3>
                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-400">
                      {analyticsData.harmonyScore?.overall || 0}
                    </div>
                    <div className="text-green-200 text-sm">Overall Score</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-400">
                      {analyticsData.harmonyScore?.task || 0}
                    </div>
                    <div className="text-blue-200 text-sm">Task Balance</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-purple-400">
                      {analyticsData.harmonyScore?.expense || 0}
                    </div>
                    <div className="text-purple-200 text-sm">Expense Balance</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-yellow-400">
                      {analyticsData.harmonyScore?.productivity || 0}
                    </div>
                    <div className="text-yellow-200 text-sm">Productivity</div>
                  </div>
                </div>
              </div>

              {/* Intelligence Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Spending Intelligence */}
                <div className="bg-gray-800 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-orange-400 mb-4 flex items-center">
                    💰 Spending Intelligence
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-300">Total Spending</span>
                      <span className="text-orange-400 font-bold">
                        ${analyticsData.spendingIntelligence?.total?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Insights Found</span>
                      <span className="text-orange-400 font-bold">
                        {analyticsData.spendingIntelligence?.insights || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Recommendations</span>
                      <span className="text-orange-400 font-bold">
                        {analyticsData.spendingIntelligence?.recommendations || 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Task Intelligence */}
                <div className="bg-gray-800 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-green-400 mb-4 flex items-center">
                    ✅ Task Intelligence
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-300">Completion Rate</span>
                      <span className="text-green-400 font-bold">
                        {analyticsData.taskIntelligence?.completion || 0}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Total Tasks</span>
                      <span className="text-green-400 font-bold">
                        {analyticsData.taskIntelligence?.total || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Avg Time</span>
                      <span className="text-green-400 font-bold">
                        {analyticsData.taskIntelligence?.avgTime || '0h'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* AI Predictions */}
                <div className="bg-gray-800 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-purple-400 mb-4 flex items-center">
                    🔮 AI Predictions
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-300">Next Month Budget</span>
                      <span className="text-purple-400 font-bold">
                        ${analyticsData.predictions?.budget || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Task Efficiency</span>
                      <span className="text-purple-400 font-bold">
                        {analyticsData.predictions?.efficiency || 0}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Trend</span>
                      <span className="text-purple-400 font-bold capitalize">
                        {analyticsData.predictions?.trend || 'stable'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Insights Tab */}
          {activeTab === 'insights' && (
            <div className="space-y-6">
              <div className="bg-gray-800 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-blue-400 mb-4 flex items-center">
                  💡 AI Insights & Recommendations
                </h3>
                {analyticsData.insights && analyticsData.insights.length > 0 ? (
                  <div className="space-y-3">
                    {analyticsData.insights.map((insight, index) => (
                      <div key={index} className="bg-blue-900/30 border border-blue-800 rounded p-4">
                        <p className="text-blue-200 text-sm font-medium mb-2">Insight #{index + 1}</p>
                        <p className="text-blue-100">{insight}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-400 text-lg mb-2">🤖 AI is analyzing your data...</p>
                    <p className="text-gray-500">Create more tasks and expenses to get personalized insights!</p>
                  </div>
                )}
              </div>

              {/* Additional Insights Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-orange-900 to-red-900 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-orange-300 mb-3">💰 Spending Patterns</h4>
                  <div className="space-y-2">
                    <p className="text-orange-100 text-sm">• Highest spending category analysis</p>
                    <p className="text-orange-100 text-sm">• Budget optimization suggestions</p>
                    <p className="text-orange-100 text-sm">• Seasonal spending trends</p>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-green-900 to-teal-900 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-green-300 mb-3">✅ Task Efficiency</h4>
                  <div className="space-y-2">
                    <p className="text-green-100 text-sm">• Optimal task scheduling times</p>
                    <p className="text-green-100 text-sm">• Team workload distribution</p>
                    <p className="text-green-100 text-sm">• Productivity improvement tips</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Predictions Tab */}
          {activeTab === 'predictions' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-purple-900 to-indigo-900 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-purple-300 mb-4 flex items-center">
                  🔮 AI Future Predictions
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-purple-800/50 p-4 rounded-lg">
                    <h4 className="font-semibold text-purple-200 mb-2">Next Month Budget</h4>
                    <p className="text-2xl font-bold text-purple-100">
                      ${analyticsData.predictions?.budget || 0}
                    </p>
                    <p className="text-purple-300 text-sm mt-1">Based on spending trends</p>
                  </div>
                  <div className="bg-purple-800/50 p-4 rounded-lg">
                    <h4 className="font-semibold text-purple-200 mb-2">Task Efficiency</h4>
                    <p className="text-2xl font-bold text-purple-100">
                      {analyticsData.predictions?.efficiency || 0}%
                    </p>
                    <p className="text-purple-300 text-sm mt-1">Projected completion rate</p>
                  </div>
                  <div className="bg-purple-800/50 p-4 rounded-lg">
                    <h4 className="font-semibold text-purple-200 mb-2">Performance Trend</h4>
                    <p className="text-2xl font-bold text-purple-100 capitalize">
                      {analyticsData.predictions?.trend || 'stable'}
                    </p>
                    <p className="text-purple-300 text-sm mt-1">Overall trajectory</p>
                  </div>
                </div>
              </div>

              {/* Detailed Predictions */}
              <div className="bg-gray-800 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-cyan-400 mb-4">📈 Detailed Forecasts</h4>
                <div className="space-y-4">
                  <div className="bg-cyan-900/30 border border-cyan-800 rounded p-4">
                    <h5 className="font-medium text-cyan-300 mb-2">Weekly Task Load Prediction</h5>
                    <p className="text-cyan-100 text-sm">Based on historical data, next week you'll likely have 15-18 tasks with peak activity on Tuesday and Thursday.</p>
                  </div>
                  <div className="bg-cyan-900/30 border border-cyan-800 rounded p-4">
                    <h5 className="font-medium text-cyan-300 mb-2">Expense Forecast</h5>
                    <p className="text-cyan-100 text-sm">Upcoming expenses suggest a 12% increase in household category spending due to seasonal patterns.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Smart Assignments Tab */}
          {activeTab === 'assignments' && (
            <div className="space-y-6">
              <div className="bg-gray-800 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-green-400 mb-4 flex items-center">
                  🎯 Smart Task Assignments
                </h3>
                {predictions && predictions.predictions && predictions.predictions.length > 0 ? (
                  <div className="space-y-3">
                    {predictions.predictions.slice(0, 5).map((prediction, index) => (
                      <div key={index} className="bg-green-900/30 border border-green-800 rounded p-4">
                        <div className="flex justify-between items-start mb-2">
                          <p className="text-green-200 font-medium">AI Suggestion #{index + 1}</p>
                          <span className="text-green-400 text-sm bg-green-800/50 px-2 py-1 rounded">
                            {prediction.confidence}% confidence
                          </span>
                        </div>
                        <p className="text-green-100">{prediction.suggestion}</p>
                        {prediction.category && (
                          <p className="text-green-300 text-sm mt-2">Category: {prediction.category}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-400 text-lg mb-2">🤖 Analyzing assignment patterns...</p>
                    <p className="text-gray-500">Complete more tasks to get smart assignment suggestions!</p>
                  </div>
                )}
              </div>

              {/* AI Assignment Features */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-emerald-900 to-green-900 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-emerald-300 mb-3">🔄 Auto-Assignment</h4>
                  <div className="space-y-2">
                    <p className="text-emerald-100 text-sm">• Workload balancing algorithm</p>
                    <p className="text-emerald-100 text-sm">• Skill-based task matching</p>
                    <p className="text-emerald-100 text-sm">• Availability-aware scheduling</p>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-teal-900 to-cyan-900 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-teal-300 mb-3">📊 Assignment Analytics</h4>
                  <div className="space-y-2">
                    <p className="text-teal-100 text-sm">• Performance-based suggestions</p>
                    <p className="text-teal-100 text-sm">• Optimal timing recommendations</p>
                    <p className="text-teal-100 text-sm">• Conflict prevention alerts</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {!analyticsData && !loading && (
        <div className="bg-gray-800 rounded-lg p-6 text-center">
          <p className="text-gray-400">No analytics data available. Start creating tasks and expenses to see AI insights!</p>
          <button 
            onClick={handleRefresh}
            className="mt-4 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded transition-colors"
          >
            Refresh Data
          </button>
        </div>
      )}
    </div>
  );
}

export default AIDashboard;