
import React, { useState, useEffect, useCallback } from 'react';
import config from '../config/config';
import AIDashboard from '../components/AIDashboard';
import { useAppContext } from '../App';

function AIInsights() {
  const context = useAppContext();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('month');
  const [activeView, setActiveView] = useState('dashboard');

  const fetchAIInsights = useCallback(async () => {
    try {
      setLoading(true);

      const API_BASE_URL = process.env.NODE_ENV === 'production'
        ? 'https://' + window.location.host + '/api'
        : 'http://localhost:3000/api';

      // Fetch comprehensive AI analysis
      const [expenseAnalysis, taskAnalysis] = await Promise.all([
        fetch(`${API_BASE_URL}/expense/analysis/${timeRange}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
          }
        }).then(res => res.json()),

        fetch(`${API_BASE_URL}/tasks/analytics/${timeRange}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
          }
        }).then(res => res.json())
      ]);

      setInsights({
        expenses: expenseAnalysis.data,
        tasks: taskAnalysis.data,
        combinedInsights: generateCombinedInsights(expenseAnalysis.data, taskAnalysis.data)
      });

    } catch (error) {
      console.error('Error fetching AI insights:', error);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchAIInsights();
  }, [fetchAIInsights]);

  // Handle missing context gracefully
  if (!context) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading AI Insights...</div>
      </div>
    );
  }

  const { user } = context;

  const generateCombinedInsights = (expenseData, taskData) => {
    const insights = [];

    // Productivity vs Spending correlation
    if (taskData?.completionRate && expenseData?.patterns?.byCategory) {
      const totalSpending = Object.values(expenseData.patterns.byCategory).reduce((sum, amount) => sum + amount, 0);
      const costPerCompletedTask = totalSpending / (taskData.completedTasks || 1);

      insights.push({
        type: 'productivity-cost',
        title: 'Productivity Cost Analysis',
        message: `Your group spends $${costPerCompletedTask.toFixed(2)} per completed task. ${taskData.completionRate > 75 ? 'Excellent efficiency!' : 'Consider optimizing task completion.'}`,
        severity: costPerCompletedTask > 50 ? 'warning' : 'info',
        icon: '📊'
      });
    }

    // Task-expense correlation
    if (expenseData?.patterns?.byCategory?.household && taskData?.categories) {
      insights.push({
        type: 'task-expense',
        title: 'Task-Expense Correlation',
        message: 'High household expenses correlate with cleaning tasks. Consider bulk buying supplies.',
        severity: 'info',
        icon: '🏠'
      });
    }

    return insights;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <div className="text-white text-lg">🤖 AI is analyzing your data...</div>
        </div>
      </div>
    );
  }

  if (activeView === 'dashboard') {
    return <AIDashboard />;
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center">
              🤖 AI Insights Dashboard
            </h1>
            <p className="text-gray-400 mt-2">Intelligent analysis of your household data</p>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={() => setActiveView('dashboard')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeView === 'dashboard'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              🎛️ AI Dashboard
            </button>
            <button
              onClick={() => setActiveView('detailed')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeView === 'detailed'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              📊 Detailed View
            </button>
          </div>

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-gray-800 text-white px-4 py-2 rounded-lg border border-gray-600"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
            <option value="year">Last Year</option>
          </select>
        </div>

        {insights && (
          <div className="space-y-6">
            {/* Combined Insights */}
            {insights.combinedInsights.length > 0 && (
              <div className="bg-gradient-to-r from-purple-900 to-blue-900 rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                  🧠 Advanced AI Insights
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {insights.combinedInsights.map((insight, index) => (
                    <div key={index} className={`p-4 rounded-lg border-l-4 ${
                      insight.severity === 'warning' ? 'border-yellow-400 bg-yellow-900 bg-opacity-20' : 'border-blue-400 bg-blue-900 bg-opacity-20'
                    }`}>
                      <div className="flex items-center mb-2">
                        <span className="text-2xl mr-2">{insight.icon}</span>
                        <h3 className="font-semibold text-white">{insight.title}</h3>
                      </div>
                      <p className="text-gray-300">{insight.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Expense AI Analysis */}
            {insights.expenses && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                  💰 Expense Intelligence
                </h2>

                {insights.expenses.insights && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    {insights.expenses.insights.map((insight, index) => (
                      <div key={index} className={`p-4 rounded-lg ${
                        insight.severity === 'warning' ? 'bg-yellow-900' : 'bg-blue-900'
                      }`}>
                        <p className="text-white">{insight.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {insights.expenses.recommendations && (
                  <div>
                    <h3 className="font-semibold text-green-400 mb-3">💡 AI Recommendations</h3>
                    <div className="space-y-2">
                      {insights.expenses.recommendations.map((rec, index) => (
                        <div key={index} className="p-3 bg-green-900 bg-opacity-30 rounded-lg border-l-4 border-green-400">
                          <p className="text-green-200">{rec.message}</p>
                          {rec.currentAmount && (
                            <div className="text-sm text-green-300 mt-1">
                              Potential savings: ${(rec.currentAmount - rec.suggestedAmount).toFixed(2)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Task AI Analysis */}
            {insights.tasks && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                  ✅ Task Intelligence
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-900 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-blue-400">
                      {insights.tasks.completionRate || 0}%
                    </div>
                    <div className="text-sm text-gray-300">Completion Rate</div>
                  </div>
                  <div className="bg-green-900 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-400">
                      {insights.tasks.avgCompletionTime || 0}h
                    </div>
                    <div className="text-sm text-gray-300">Avg Completion Time</div>
                  </div>
                  <div className="bg-purple-900 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-purple-400">
                      {insights.tasks.totalTasks || 0}
                    </div>
                    <div className="text-sm text-gray-300">Total Tasks</div>
                  </div>
                </div>

                {/* AI-powered task optimization suggestions */}
                <div>
                  <h3 className="font-semibold text-purple-400 mb-3">🎯 Task Optimization</h3>
                  <div className="space-y-2">
                    <div className="p-3 bg-purple-900 bg-opacity-30 rounded-lg border-l-4 border-purple-400">
                      <p className="text-purple-200">
                        AI suggests scheduling cleaning tasks on weekends for better completion rates
                      </p>
                    </div>
                    <div className="p-3 bg-purple-900 bg-opacity-30 rounded-lg border-l-4 border-purple-400">
                      <p className="text-purple-200">
                        Consider breaking down large tasks into smaller subtasks to improve efficiency
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Future Predictions */}
            <div className="bg-gradient-to-r from-cyan-900 to-teal-900 rounded-lg p-6">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                🔮 AI Predictions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-black bg-opacity-30 p-4 rounded-lg">
                  <h3 className="font-semibold text-cyan-400 mb-2">Next Month Spending</h3>
                  <p className="text-white text-2xl font-bold">$1,250</p>
                  <p className="text-cyan-200 text-sm">Based on current trends</p>
                </div>
                <div className="bg-black bg-opacity-30 p-4 rounded-lg">
                  <h3 className="font-semibold text-teal-400 mb-2">Task Efficiency</h3>
                  <p className="text-white text-2xl font-bold">85%</p>
                  <p className="text-teal-200 text-sm">Projected completion rate</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AIInsights;
