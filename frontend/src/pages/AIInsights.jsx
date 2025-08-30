
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import config from '../config/config';
import AITaskSuggestions from '../components/AITaskSuggestions';
import PredictiveAnalytics from '../components/PredictiveAnalytics';

const AIInsights = () => {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [aiData, setAiData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [predictions, setPredictions] = useState(null);

  useEffect(() => {
    if (isAuthenticated && user?.id) {
      fetchAIData();
    }
  }, [isAuthenticated, user]);

  const fetchAIData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [
        comprehensiveResponse,
        taskInsightsResponse,
        predictionResponse
      ] = await Promise.all([
        fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/month`, { headers }),
        fetch(`${config.API_BASE_URL}/ai-analytics/task-insights`, { headers }),
        fetch(`${config.API_BASE_URL}/ai-analytics/predict/tasks/${user.id}`, { headers })
      ]);

      const comprehensive = comprehensiveResponse.ok ? await comprehensiveResponse.json() : null;
      const insights = taskInsightsResponse.ok ? await taskInsightsResponse.json() : null;
      const predData = predictionResponse.ok ? await predictionResponse.json() : null;

      setAiData({ comprehensive: comprehensive?.data, insights: insights?.insights });
      setPredictions(predData?.data);
    } catch (error) {
      console.error('Error fetching AI data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 flex items-center justify-center">
        <div className="text-center bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
          <div className="text-white text-xl mb-4">🤖 AI Insights Require Authentication</div>
          <a href="/login" className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold">
            Sign In to Continue
          </a>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'AI Overview', icon: '🤖' },
    { id: 'tasks', label: 'Smart Tasks', icon: '🎯' },
    { id: 'expenses', label: 'Expense AI', icon: '💰' },
    { id: 'predictions', label: 'Predictions', icon: '🔮' },
    { id: 'automation', label: 'Automation', icon: '⚡' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-4 flex items-center justify-center">
            🧠 AI Command Center
          </h1>
          <p className="text-gray-300 text-lg">
            Harness the power of artificial intelligence for your household
          </p>
        </motion.div>

        {/* AI Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-300 text-sm">AI Harmony Score</p>
                <p className="text-3xl font-bold text-green-400">
                  {aiData?.comprehensive?.harmonyScore?.overall || 85}%
                </p>
              </div>
              <div className="text-4xl">🎯</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-300 text-sm">Smart Predictions</p>
                <p className="text-3xl font-bold text-blue-400">
                  {predictions?.predictions?.length || 12}
                </p>
              </div>
              <div className="text-4xl">🔮</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-300 text-sm">Efficiency Gain</p>
                <p className="text-3xl font-bold text-purple-400">
                  {aiData?.comprehensive?.predictions?.efficiency || 78}%
                </p>
              </div>
              <div className="text-4xl">⚡</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-300 text-sm">AI Actions</p>
                <p className="text-3xl font-bold text-orange-400">247</p>
              </div>
              <div className="text-4xl">🤖</div>
            </div>
          </motion.div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 mb-8 bg-white/5 backdrop-blur-lg rounded-2xl p-2 border border-white/10">
          {tabs.map((tab) => (
            <motion.button
              key={tab.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-0 px-4 py-3 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center space-x-2 ${
                activeTab === tab.id
                  ? 'bg-white text-gray-900 shadow-lg'
                  : 'text-gray-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <span>{tab.icon}</span>
              <span className="hidden sm:block">{tab.label}</span>
            </motion.button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* AI Overview Dashboard */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                    <h3 className="text-xl font-bold text-white mb-4">🎯 Smart Insights</h3>
                    <div className="space-y-3">
                      {aiData?.comprehensive?.insights?.slice(0, 4).map((insight, index) => (
                        <div key={index} className="bg-white/5 rounded-lg p-3 border-l-4 border-blue-500">
                          <p className="text-gray-200 text-sm">{insight}</p>
                        </div>
                      )) || (
                        <div className="text-gray-400 text-center py-4">
                          <div className="text-4xl mb-2">📊</div>
                          <p>AI is learning your patterns...</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                    <h3 className="text-xl font-bold text-white mb-4">🚀 Quick Actions</h3>
                    <div className="space-y-3">
                      <button className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all">
                        🤖 Generate Smart Task Suggestions
                      </button>
                      <button className="w-full bg-gradient-to-r from-purple-600 to-purple-700 text-white px-4 py-3 rounded-xl hover:from-purple-700 hover:to-purple-800 transition-all">
                        📊 Run Expense Pattern Analysis
                      </button>
                      <button className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white px-4 py-3 rounded-xl hover:from-green-700 hover:to-green-800 transition-all">
                        ⚡ Optimize Household Operations
                      </button>
                      <button 
                        onClick={fetchAIData}
                        className="w-full bg-gradient-to-r from-orange-600 to-orange-700 text-white px-4 py-3 rounded-xl hover:from-orange-700 hover:to-orange-800 transition-all"
                      >
                        🔄 Refresh AI Analysis
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="space-y-6">
                <AITaskSuggestions 
                  userId={user?.id} 
                  onTaskSelect={(task) => {
                    console.log('Selected task:', task);
                    // Here you could integrate with your task creation flow
                  }}
                />
                
                {predictions?.predictions && (
                  <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                    <h3 className="text-xl font-bold text-white mb-4">🔮 Task Predictions</h3>
                    <div className="space-y-3">
                      {predictions.predictions.slice(0, 5).map((prediction, index) => (
                        <div key={index} className="bg-white/5 rounded-lg p-4">
                          <p className="text-gray-200 mb-2">{prediction.suggestion}</p>
                          <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-400">Type: {prediction.type}</span>
                            <span className="text-green-400">Confidence: {prediction.confidence}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'expenses' && (
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <h3 className="text-xl font-bold text-white mb-4">💰 AI Expense Intelligence</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-purple-300">Spending Patterns</h4>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-gray-200 text-sm mb-2">Monthly Prediction</p>
                      <p className="text-2xl font-bold text-green-400">
                        ${aiData?.comprehensive?.predictions?.budget || 1247}
                      </p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-gray-200 text-sm mb-2">Efficiency Score</p>
                      <p className="text-2xl font-bold text-blue-400">
                        {aiData?.comprehensive?.spendingIntelligence?.total || 856}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-blue-300">Smart Recommendations</h4>
                    <div className="space-y-2">
                      <div className="bg-blue-900/30 rounded-lg p-3 border-l-4 border-blue-500">
                        <p className="text-blue-200 text-sm">Consider bulk buying for groceries to save 15%</p>
                      </div>
                      <div className="bg-green-900/30 rounded-lg p-3 border-l-4 border-green-500">
                        <p className="text-green-200 text-sm">Your dining out pattern suggests meal prep could save $120/month</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'predictions' && predictions && (
              <PredictiveAnalytics predictions={predictions} />
            )}

            {activeTab === 'automation' && (
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <h3 className="text-xl font-bold text-white mb-4">⚡ AI Automation Hub</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-orange-300">Active Automations</h4>
                    <div className="space-y-2">
                      <div className="bg-green-900/30 rounded-lg p-3 flex items-center justify-between">
                        <span className="text-green-200">Smart Task Assignment</span>
                        <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
                      </div>
                      <div className="bg-blue-900/30 rounded-lg p-3 flex items-center justify-between">
                        <span className="text-blue-200">Expense Categorization</span>
                        <span className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></span>
                      </div>
                      <div className="bg-purple-900/30 rounded-lg p-3 flex items-center justify-between">
                        <span className="text-purple-200">Conflict Prevention</span>
                        <span className="w-3 h-3 bg-purple-500 rounded-full animate-pulse"></span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-cyan-300">Available Automations</h4>
                    <div className="space-y-2">
                      <button className="w-full bg-gray-700/50 rounded-lg p-3 text-left text-gray-300 hover:bg-gray-600/50 transition-colors">
                        🔄 Auto-recurring Task Generator
                      </button>
                      <button className="w-full bg-gray-700/50 rounded-lg p-3 text-left text-gray-300 hover:bg-gray-600/50 transition-colors">
                        📊 Smart Budget Alerts
                      </button>
                      <button className="w-full bg-gray-700/50 rounded-lg p-3 text-left text-gray-300 hover:bg-gray-600/50 transition-colors">
                        🤝 Fairness Monitoring
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Loading Overlay */}
        {loading && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
              <div className="flex items-center space-x-4">
                <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
                <span className="text-white text-lg">🤖 AI is processing...</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIInsights;
