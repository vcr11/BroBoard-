import React, { useState, useEffect, useCallback } from 'react';
import { expenseAPI, taskAPI } from '../api/api';

function Analytics() {
  const [taskAnalytics, setTaskAnalytics] = useState(null);
  const [productivityMetrics, setProductivityMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7days');

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch expense analytics
      const expenseResponse = await api.get(`/analytics/expenses?timeRange=${timeRange}`).catch(() => ({ data: null }));

      // Fetch task analytics  
      const taskResponse = await api.get(`/analytics/tasks?timeRange=${timeRange}`).catch(() => ({ data: null }));
      setTaskAnalytics(taskResponse.data);

      // Calculate productivity metrics
      calculateProductivityMetrics(expenseResponse.data, taskResponse.data);

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [timeRange]); // Added timeRange as a dependency

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const calculateProductivityMetrics = (expenseData, taskData) => {
    const metrics = {
      efficiencyScore: 0,
      costPerTask: 0,
      taskCompletionRate: 0,
      spendingTrend: 'stable',
      productivityTrend: 'stable',
      recommendations: []
    };

    if (taskData) {
      metrics.taskCompletionRate = taskData.completionRate || 0;
      metrics.efficiencyScore = Math.min(100, metrics.taskCompletionRate * 1.2);

      if (taskData.totalTasks > 0) {
        metrics.costPerTask = (expenseData?.totalExpenses || 0) / taskData.totalTasks;
      }

      // Generate recommendations
      if (metrics.taskCompletionRate < 50) {
        metrics.recommendations.push('📋 Consider redistributing tasks more evenly among roommates');
      }
      if (metrics.costPerTask > 50) {
        metrics.recommendations.push('💰 Review expense categories - cost per task seems high');
      }
      if (taskData.overdueTasks > 0) {
        metrics.recommendations.push('⏰ Focus on completing overdue tasks to improve efficiency');
      }
    }

    setProductivityMetrics(metrics);
  };

  const renderProgressBar = (percentage, color = 'blue') => (
    <div className="w-full bg-gray-700 rounded-full h-2">
      <div 
        className={`h-2 rounded-full bg-${color}-500 transition-all duration-500`}
        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
      ></div>
    </div>
  );

  const renderTrendIndicator = (trend) => {
    if (trend === 'up') return <span className="text-green-400">📈</span>;
    if (trend === 'down') return <span className="text-red-400">📉</span>;
    return <span className="text-gray-400">➡️</span>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <div className="text-white text-lg">Loading advanced analytics...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white flex items-center gap-3">
            <span className="text-5xl">📊</span>
            Advanced Analytics
          </h1>

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none"
          >
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
          </select>
        </div>

        {/* Productivity Overview */}
        {productivityMetrics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl p-6 text-white">
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                🎯 Efficiency Score
              </h3>
              <p className="text-3xl font-bold">{Math.round(productivityMetrics.efficiencyScore)}%</p>
              {renderProgressBar(productivityMetrics.efficiencyScore, 'purple')}
            </div>

            <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-xl p-6 text-white">
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                ✅ Task Completion
              </h3>
              <p className="text-3xl font-bold">{Math.round(productivityMetrics.taskCompletionRate)}%</p>
              {renderProgressBar(productivityMetrics.taskCompletionRate, 'green')}
            </div>

            <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                💰 Cost per Task
              </h3>
              <p className="text-3xl font-bold">${productivityMetrics.costPerTask.toFixed(2)}</p>
              <p className="text-blue-200 text-sm mt-1">Average spending</p>
            </div>

            <div className="bg-gradient-to-r from-orange-600 to-orange-700 rounded-xl p-6 text-white">
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                📈 Trends
              </h3>
              <div className="flex items-center gap-2">
                {renderTrendIndicator(productivityMetrics.productivityTrend)}
                <span className="text-lg">Productivity</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                {renderTrendIndicator(productivityMetrics.spendingTrend)}
                <span className="text-lg">Spending</span>
              </div>
            </div>
          </div>
        )}

        {/* Task Analytics */}
        {taskAnalytics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                📋 Task Performance
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Completed Tasks</span>
                  <span className="text-green-400 font-bold">{taskAnalytics.completedTasks || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Pending Tasks</span>
                  <span className="text-yellow-400 font-bold">{taskAnalytics.pendingTasks || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Overdue Tasks</span>
                  <span className="text-red-400 font-bold">{taskAnalytics.overdueTasks || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Average Completion Time</span>
                  <span className="text-blue-400 font-bold">{taskAnalytics.avgCompletionTime || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                👥 Team Performance
              </h3>
              <div className="space-y-4">
                {taskAnalytics.memberPerformance?.map((member, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">{member.name}</span>
                      <span className="text-white font-bold">{member.completionRate}%</span>
                    </div>
                    {renderProgressBar(member.completionRate, 'indigo')}
                  </div>
                )) || (
                  <p className="text-gray-400">No team data available</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Recommendations */}
        {productivityMetrics?.recommendations?.length > 0 && (
          <div className="bg-gradient-to-r from-indigo-800 to-indigo-750 rounded-xl p-6 border border-indigo-700/50 mb-8">
            <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              💡 Smart Recommendations
            </h3>
            <div className="space-y-3">
              {productivityMetrics.recommendations.map((rec, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-indigo-900/30 rounded-lg">
                  <div className="text-2xl">💡</div>
                  <p className="text-gray-200 leading-relaxed">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Analytics;