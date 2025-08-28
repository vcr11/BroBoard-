
import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api/api';

function Analytics() {
  const [analytics, setAnalytics] = useState({
    totalExpenses: 0,
    categoryBreakdown: {},
    monthlyTrends: [],
    userSpending: {},
    avgExpenseAmount: 0
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('month');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      const response = await expenseAPI.getAnalytics(timeRange);
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const categoryEmojis = {
    food: '🍕',
    groceries: '🛒',
    transportation: '🚗',
    entertainment: '🎬',
    utilities: '⚡',
    housing: '🏠',
    shopping: '🛍️',
    health: '🏥',
    other: '📝'
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-white">Expense Analytics</h1>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-gray-800 border border-gray-600 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
            <option value="year">Last Year</option>
          </select>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-green-600/20 to-green-500/20 border border-green-500/30 rounded-xl p-6">
            <div className="text-2xl font-bold text-green-400">${analytics.totalExpenses?.toFixed(2) || '0.00'}</div>
            <div className="text-sm text-gray-300">Total Expenses</div>
          </div>
          <div className="bg-gradient-to-r from-blue-600/20 to-blue-500/20 border border-blue-500/30 rounded-xl p-6">
            <div className="text-2xl font-bold text-blue-400">${analytics.avgExpenseAmount?.toFixed(2) || '0.00'}</div>
            <div className="text-sm text-gray-300">Avg per Expense</div>
          </div>
          <div className="bg-gradient-to-r from-purple-600/20 to-purple-500/20 border border-purple-500/30 rounded-xl p-6">
            <div className="text-2xl font-bold text-purple-400">{Object.keys(analytics.categoryBreakdown || {}).length}</div>
            <div className="text-sm text-gray-300">Categories Used</div>
          </div>
          <div className="bg-gradient-to-r from-yellow-600/20 to-yellow-500/20 border border-yellow-500/30 rounded-xl p-6">
            <div className="text-2xl font-bold text-yellow-400">{analytics.monthlyTrends?.length || 0}</div>
            <div className="text-sm text-gray-300">Active Months</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Category Breakdown */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
            <h3 className="text-lg font-semibold text-white mb-4">Spending by Category</h3>
            <div className="space-y-3">
              {Object.entries(analytics.categoryBreakdown || {}).map(([category, amount]) => {
                const percentage = ((amount / analytics.totalExpenses) * 100).toFixed(1);
                return (
                  <div key={category} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{categoryEmojis[category] || '📝'}</span>
                      <span className="text-gray-300 capitalize">{category}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-400 min-w-16">${amount.toFixed(2)}</span>
                      <span className="text-xs text-gray-500">({percentage}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* User Spending */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
            <h3 className="text-lg font-semibold text-white mb-4">Spending by User</h3>
            <div className="space-y-4">
              {Object.entries(analytics.userSpending || {}).map(([userId, data]) => (
                <div key={userId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      {data.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <span className="text-white">{data.name || `User ${userId}`}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-blue-400 font-semibold">${data.totalSpent?.toFixed(2) || '0.00'}</div>
                    <div className="text-xs text-gray-400">{data.expenseCount || 0} expenses</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Trends */}
          <div className="lg:col-span-2 bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
            <h3 className="text-lg font-semibold text-white mb-4">Monthly Spending Trend</h3>
            <div className="space-y-3">
              {analytics.monthlyTrends?.map((month, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-gray-300">{month.month}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-purple-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(month.amount / Math.max(...analytics.monthlyTrends.map(m => m.amount))) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-400 min-w-20">${month.amount?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              )) || <div className="text-gray-400">No data available</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Analytics;
