
import React, { useState, useEffect } from 'react';
import { taskAPI, analyticsAPI } from '../api/api';

function Analytics() {
  const [analytics, setAnalytics] = useState({
    taskCompletion: [],
    userPerformance: [],
    timeDistribution: {},
    categoryBreakdown: {}
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('week');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      const response = await analyticsAPI.getGroupAnalytics(timeRange);
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const CompletionChart = ({ data }) => (
    <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
      <h3 className="text-lg font-semibold text-white mb-4">Task Completion Trend</h3>
      <div className="space-y-3">
        {data.map((item, index) => (
          <div key={index} className="flex items-center justify-between">
            <span className="text-gray-300">{item.date}</span>
            <div className="flex items-center gap-2">
              <div className="w-32 bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${(item.completed / item.total) * 100}%` }}
                />
              </div>
              <span className="text-sm text-gray-400 min-w-12">
                {item.completed}/{item.total}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-white">Analytics</h1>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-gray-800 border border-gray-600 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12">Loading analytics...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Task Completion Chart */}
            <CompletionChart data={analytics.taskCompletion} />

            {/* User Performance */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
              <h3 className="text-lg font-semibold text-white mb-4">User Performance</h3>
              <div className="space-y-4">
                {analytics.userPerformance.map((user, index) => (
                  <div key={user.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-white">{user.name}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-green-400 font-semibold">
                        {user.completionRate}%
                      </div>
                      <div className="text-xs text-gray-400">
                        {user.completed}/{user.total} tasks
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Time Distribution */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
              <h3 className="text-lg font-semibold text-white mb-4">Task Time Distribution</h3>
              <div className="space-y-3">
                {Object.entries(analytics.timeDistribution).map(([time, count]) => (
                  <div key={time} className="flex items-center justify-between">
                    <span className="text-gray-300 capitalize">{time}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full"
                          style={{ width: `${(count / Math.max(...Object.values(analytics.timeDistribution))) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-400 min-w-8">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
              <h3 className="text-lg font-semibold text-white mb-4">Task Categories</h3>
              <div className="space-y-3">
                {Object.entries(analytics.categoryBreakdown).map(([category, count]) => (
                  <div key={category} className="flex items-center justify-between">
                    <span className="text-gray-300 capitalize">{category}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-purple-500 h-2 rounded-full"
                          style={{ width: `${(count / Math.max(...Object.values(analytics.categoryBreakdown))) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-400 min-w-8">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Analytics;
