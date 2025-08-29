
import React, { useState, useEffect, useCallback } from 'react';
import config from '../config/config';

function AIDashboard() {
  const [aiData, setAiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [timeRange, setTimeRange] = useState('month');

  const fetchAIData = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');

      const [comprehensive, harmonyScore, recommendations] = await Promise.all([
        fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/${timeRange}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(res => res.json()),

        fetch(`${config.API_BASE_URL}/ai-analytics/harmony-score`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(res => res.json()),

        fetch(`${config.API_BASE_URL}/ai-analytics/budget-recommendations`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(res => res.json())
      ]);

      setAiData({
        comprehensive: comprehensive.data,
        harmonyScore: harmonyScore.data,
        recommendations: recommendations.data
      });

    } catch (error) {
      console.error('Error fetching AI data:', error);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchAIData();
  }, [fetchAIData]);

  const assignTaskWithAI = async (taskData) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/ai-analytics/assign-task`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(taskData)
      });

      if (response.ok) {
        const result = await response.json();
        return result.data;
      }
    } catch (error) {
      console.error('Error assigning task with AI:', error);
    }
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

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center">
              🤖 AI Command Center
            </h1>
            <p className="text-gray-400 mt-2">Intelligent household management powered by AI</p>
          </div>

          <div className="flex items-center space-x-4">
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

            <button
              onClick={fetchAIData}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              🔄 Refresh AI Data
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 mb-8 bg-gray-800 p-1 rounded-lg">
          {[
            { id: 'overview', label: '📊 Overview', icon: '📊' },
            { id: 'insights', label: '🧠 Insights', icon: '🧠' },
            { id: 'predictions', label: '🔮 Predictions', icon: '🔮' },
            { id: 'assignments', label: '🎯 Smart Assignments', icon: '🎯' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {aiData && (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Harmony Score */}
                <div className="bg-gradient-to-r from-green-900 to-blue-900 rounded-lg p-6">
                  <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                    🎵 Household Harmony Score
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-4xl font-bold text-green-400">
                        {aiData.harmonyScore?.overallScore || 0}
                      </div>
                      <div className="text-sm text-gray-300">Overall Score</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-400">
                        {aiData.harmonyScore?.breakdown?.taskBalance || 0}
                      </div>
                      <div className="text-sm text-gray-300">Task Balance</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-400">
                        {aiData.harmonyScore?.breakdown?.expenseBalance || 0}
                      </div>
                      <div className="text-sm text-gray-300">Expense Balance</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-400">
                        {aiData.harmonyScore?.breakdown?.productivity || 0}
                      </div>
                      <div className="text-sm text-gray-300">Productivity</div>
                    </div>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-gray-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-3">💰 Spending Intelligence</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Total Spending</span>
                        <span className="text-white font-bold">
                          ${aiData.comprehensive?.expenses?.totalSpending?.toFixed(2) || '0.00'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Insights Found</span>
                        <span className="text-green-400">
                          {aiData.comprehensive?.expenses?.insights?.length || 0}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Recommendations</span>
                        <span className="text-blue-400">
                          {aiData.comprehensive?.expenses?.recommendations?.length || 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-3">✅ Task Intelligence</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Completion Rate</span>
                        <span className="text-white font-bold">
                          {aiData.comprehensive?.tasks?.completionRate || 0}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Total Tasks</span>
                        <span className="text-green-400">
                          {aiData.comprehensive?.tasks?.totalTasks || 0}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Avg Time</span>
                        <span className="text-blue-400">
                          {aiData.comprehensive?.tasks?.avgCompletionTime?.toFixed(1) || 0}h
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-3">🔮 AI Predictions</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Next Month Budget</span>
                        <span className="text-white font-bold">
                          ${aiData.comprehensive?.predictions?.nextMonthSpending || 0}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Task Efficiency</span>
                        <span className="text-green-400">
                          {aiData.comprehensive?.predictions?.taskEfficiency || 0}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Trend</span>
                        <span className={`${aiData.harmonyScore?.trendDirection === 'improving' ? 'text-green-400' : 'text-yellow-400'}`}>
                          {aiData.harmonyScore?.trendDirection || 'stable'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Insights Tab */}
            {activeTab === 'insights' && (
              <div className="space-y-6">
                {/* Cross-Domain Insights */}
                {aiData.comprehensive?.crossDomainInsights?.length > 0 && (
                  <div className="bg-gradient-to-r from-purple-900 to-blue-900 rounded-lg p-6">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                      🧠 Advanced AI Insights
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {aiData.comprehensive.crossDomainInsights.map((insight, index) => (
                        <div
                          key={index}
                          className={`p-4 rounded-lg border-l-4 ${
                            insight.severity === 'warning'
                              ? 'border-yellow-400 bg-yellow-900 bg-opacity-20'
                              : 'border-blue-400 bg-blue-900 bg-opacity-20'
                          }`}
                        >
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

                {/* Expense Insights */}
                {aiData.comprehensive?.expenses?.insights?.length > 0 && (
                  <div className="bg-gray-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-green-400 mb-4">💡 Expense Insights</h3>
                    <div className="space-y-3">
                      {aiData.comprehensive.expenses.insights.map((insight, index) => (
                        <div
                          key={index}
                          className={`p-3 rounded-lg ${
                            insight.severity === 'warning' ? 'bg-yellow-900 bg-opacity-30' : 'bg-blue-900 bg-opacity-30'
                          }`}
                        >
                          <p className="text-gray-200">{insight.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Smart Recommendations */}
                {aiData.recommendations?.recommendations?.length > 0 && (
                  <div className="bg-gray-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-purple-400 mb-4">🎯 Smart Recommendations</h3>
                    <div className="space-y-3">
                      {aiData.recommendations.recommendations.map((rec, index) => (
                        <div key={index} className="p-4 bg-purple-900 bg-opacity-30 rounded-lg border-l-4 border-purple-400">
                          <p className="text-purple-200">{rec.message}</p>
                          {rec.potentialSavings && (
                            <div className="text-sm text-purple-300 mt-2">
                              💰 Potential savings: ${rec.potentialSavings.toFixed(2)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Predictions Tab */}
            {activeTab === 'predictions' && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-cyan-900 to-teal-900 rounded-lg p-6">
                  <h2 className="text-xl font-bold text-white mb-6 flex items-center">
                    🔮 AI Predictions & Forecasts
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="bg-black bg-opacity-30 p-6 rounded-lg">
                      <h3 className="font-semibold text-cyan-400 mb-2">Next Month Spending</h3>
                      <p className="text-white text-3xl font-bold">
                        ${aiData.comprehensive?.predictions?.nextMonthSpending || 0}
                      </p>
                      <p className="text-cyan-200 text-sm">Based on current trends</p>
                    </div>

                    <div className="bg-black bg-opacity-30 p-6 rounded-lg">
                      <h3 className="font-semibold text-teal-400 mb-2">Task Efficiency</h3>
                      <p className="text-white text-3xl font-bold">
                        {aiData.comprehensive?.predictions?.taskEfficiency || 0}%
                      </p>
                      <p className="text-teal-200 text-sm">Projected completion rate</p>
                    </div>

                    <div className="bg-black bg-opacity-30 p-6 rounded-lg">
                      <h3 className="font-semibold text-purple-400 mb-2">Harmony Trend</h3>
                      <p className="text-white text-3xl font-bold capitalize">
                        {aiData.harmonyScore?.trendDirection || 'Stable'}
                      </p>
                      <p className="text-purple-200 text-sm">Overall household balance</p>
                    </div>
                  </div>

                  {/* Prediction Recommendations */}
                  {aiData.comprehensive?.predictions?.recommendations?.length > 0 && (
                    <div className="mt-6">
                      <h4 className="font-semibold text-white mb-3">🎯 Optimization Suggestions</h4>
                      <div className="space-y-2">
                        {aiData.comprehensive.predictions.recommendations.map((rec, index) => (
                          <div key={index} className="p-3 bg-cyan-900 bg-opacity-40 rounded-lg">
                            <p className="text-cyan-200">{rec}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Smart Assignments Tab */}
            {activeTab === 'assignments' && (
              <div className="space-y-6">
                <AITaskAssignmentDemo onAssign={assignTaskWithAI} />
                
                {/* Workload Distribution */}
                {aiData.comprehensive?.workload && (
                  <div className="bg-gray-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">⚖️ Workload Distribution</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Task Distribution */}
                      {aiData.comprehensive.workload.taskDistribution && (
                        <div>
                          <h4 className="font-medium text-gray-300 mb-3">Task Distribution</h4>
                          {Object.entries(aiData.comprehensive.workload.taskDistribution).map(([name, data]) => (
                            <div key={name} className="mb-3">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-gray-400">{name}</span>
                                <span className="text-white font-medium">{data.total} tasks</span>
                              </div>
                              <div className="w-full bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-blue-500 h-2 rounded-full"
                                  style={{ width: `${(data.completed / Math.max(data.total, 1)) * 100}%` }}
                                ></div>
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                {data.completed} completed
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Expense Distribution */}
                      {aiData.comprehensive.workload.expenseDistribution && (
                        <div>
                          <h4 className="font-medium text-gray-300 mb-3">Expense Distribution</h4>
                          {Object.entries(aiData.comprehensive.workload.expenseDistribution).map(([name, amount]) => (
                            <div key={name} className="mb-3">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-gray-400">{name}</span>
                                <span className="text-white font-medium">${amount.toFixed(2)}</span>
                              </div>
                              <div className="w-full bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-green-500 h-2 rounded-full"
                                  style={{ 
                                    width: `${(amount / Math.max(...Object.values(aiData.comprehensive.workload.expenseDistribution))) * 100}%` 
                                  }}
                                ></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// AI Task Assignment Demo Component
function AITaskAssignmentDemo({ onAssign }) {
  const [taskData, setTaskData] = useState({
    taskTitle: '',
    taskDescription: '',
    priority: 'medium',
    dueDate: ''
  });
  const [assignmentResult, setAssignmentResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAssign = async () => {
    if (!taskData.taskTitle.trim()) return;

    setLoading(true);
    try {
      const result = await onAssign(taskData);
      setAssignmentResult(result);
    } catch (error) {
      console.error('Assignment failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-indigo-900 to-purple-900 rounded-lg p-6">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center">
        🎯 AI-Powered Task Assignment
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">Task Title</label>
            <input
              type="text"
              value={taskData.taskTitle}
              onChange={(e) => setTaskData(prev => ({...prev, taskTitle: e.target.value}))}
              className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600"
              placeholder="e.g., Clean Kitchen"
            />
          </div>

          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">Description</label>
            <textarea
              value={taskData.taskDescription}
              onChange={(e) => setTaskData(prev => ({...prev, taskDescription: e.target.value}))}
              className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600"
              rows="3"
              placeholder="Task description..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Priority</label>
              <select
                value={taskData.priority}
                onChange={(e) => setTaskData(prev => ({...prev, priority: e.target.value}))}
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Due Date</label>
              <input
                type="date"
                value={taskData.dueDate}
                onChange={(e) => setTaskData(prev => ({...prev, dueDate: e.target.value}))}
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600"
              />
            </div>
          </div>

          <button
            onClick={handleAssign}
            disabled={loading || !taskData.taskTitle.trim()}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            {loading ? '🤖 AI is analyzing...' : '🎯 Assign with AI'}
          </button>
        </div>

        <div>
          {assignmentResult && (
            <div className="bg-black bg-opacity-30 rounded-lg p-4">
              <h3 className="font-semibold text-white mb-3">🎯 AI Assignment Result</h3>
              
              <div className="mb-4 p-3 bg-green-900 bg-opacity-40 rounded-lg border-l-4 border-green-400">
                <div className="font-medium text-green-200">
                  Assigned to: {assignmentResult.assignedTo?.name}
                </div>
                <div className="text-sm text-green-300 mt-1">
                  Score: {assignmentResult.assignedTo?.score?.toFixed(1)}/100
                </div>
                <div className="text-sm text-green-300 mt-2">
                  {assignmentResult.reasoning}
                </div>
              </div>

              {assignmentResult.allScores && (
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-2">All Candidates:</h4>
                  <div className="space-y-2">
                    {assignmentResult.allScores.slice(0, 3).map((score, index) => (
                      <div key={index} className="text-sm text-gray-400 flex justify-between">
                        <span>{score.name}</span>
                        <span>{score.score?.toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIDashboard;
