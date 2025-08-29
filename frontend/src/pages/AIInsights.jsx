import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { useAuth } from '../contexts/AuthContext';

const AIInsights = () => {
  const { isAuthenticated } = useAuth();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to fetch insights, memoized or stable reference needed for dependency array
  const fetchInsights = React.useCallback(async () => {
    if (!isAuthenticated) {
      setError('Please log in to view AI insights');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [expenseResponse, taskResponse, analyticsResponse] = await Promise.all([
        api.get('/api/ai-analytics/comprehensive/month').catch(() => ({ data: null })),
        api.get('/api/ai-analytics/predict/tasks/1').catch(() => ({ data: null })),
        api.get('/api/ai-analytics/harmony-score').catch(() => ({ data: null }))
      ]);

      const expenseData = expenseResponse.data;
      const taskData = taskResponse.data;
      const analyticsData = analyticsResponse.data;

      // Generate combined insights
      const combinedInsights = generateCombinedInsights(expenseData, taskData);

      setInsights({
        expenses: expenseData,
        tasks: taskData,
        analytics: analyticsData,
        combinedInsights
      });
    } catch (error) {
      console.error('Error fetching AI insights:', error);
      setError('Failed to load AI insights');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view AI insights</div>
          <a href="/login" className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  const generateCombinedInsights = (expenseData, taskData) => {
    const insights = [];

    try {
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

      // Default insight if no data
      if (insights.length === 0) {
        insights.push({
          type: 'getting-started',
          title: 'Getting Started',
          message: 'Add more tasks and expenses to see AI-powered insights about your group\'s patterns.',
          severity: 'info',
          icon: '🚀'
        });
      }
    } catch (error) {
      console.error('Error generating combined insights:', error);
    }

    return insights;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-xl mb-4">Error loading insights</div>
          <div className="text-gray-300 mb-4">{error}</div>
          <button
            onClick={fetchInsights}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            🧠 AI Insights Dashboard
          </h1>
          <p className="text-gray-300 text-lg">
            Intelligent analysis of your group's patterns and behaviors
          </p>
        </div>

        {insights && (
          <div className="space-y-6">
            {/* Combined Insights */}
            {insights.combinedInsights && insights.combinedInsights.length > 0 && (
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

                {insights.expenses.insights && insights.expenses.insights.length > 0 && (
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

                {insights.expenses.recommendations && insights.expenses.recommendations.length > 0 && (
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
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIInsights;