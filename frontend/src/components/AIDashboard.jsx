import React, { useState, useEffect } from 'react';
import wsService from '../services/websocketService';

function AIDashboard() {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('month');
  const [lastUpdated, setLastUpdated] = useState(null);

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
      }

      if (predictionsResponse.ok) {
        const predictionsResult = await predictionsResponse.json();
        setPredictions(predictionsResult.data);
      }

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh data every 30 seconds
  useEffect(() => {
    fetchAnalytics();

    const interval = setInterval(fetchAnalytics, 30000);

    // Listen for real-time updates via WebSocket
    wsService.on('analytics_update', (data) => {
      setAnalyticsData(prevData => ({
        ...prevData,
        ...data
      }));
      setLastUpdated(new Date());
    });

    return () => {
      clearInterval(interval);
      wsService.off('analytics_update');
    };
  }, [timeRange]);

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
          <button className="bg-purple-600 text-white px-4 py-2 rounded">
            📊 Overview
          </button>
          <button className="text-purple-300 hover:text-white px-4 py-2 rounded transition-colors">
            💡 Insights
          </button>
          <button className="text-purple-300 hover:text-white px-4 py-2 rounded transition-colors">
            🔮 Predictions
          </button>
          <button className="text-purple-300 hover:text-white px-4 py-2 rounded transition-colors">
            🎯 Smart Assignments
          </button>
        </div>
      </div>

      {analyticsData && (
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

          {/* AI Insights */}
          {analyticsData.insights && analyticsData.insights.length > 0 && (
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-blue-400 mb-4 flex items-center">
                💡 AI Insights
              </h3>
              <div className="space-y-2">
                {analyticsData.insights.map((insight, index) => (
                  <div key={index} className="bg-blue-900/30 border border-blue-800 rounded p-3">
                    <p className="text-blue-200">{insight}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Task Predictions */}
          {predictions && predictions.predictions && predictions.predictions.length > 0 && (
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-green-400 mb-4 flex items-center">
                🎯 Smart Task Suggestions
              </h3>
              <div className="space-y-2">
                {predictions.predictions.slice(0, 3).map((prediction, index) => (
                  <div key={index} className="bg-green-900/30 border border-green-800 rounded p-3">
                    <div className="flex justify-between items-center">
                      <p className="text-green-200">{prediction.suggestion}</p>
                      <span className="text-green-400 text-sm">
                        {prediction.confidence}% confidence
                      </span>
                    </div>
                  </div>
                ))}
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