import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import AIHelper from '../utils/aiHelper';
import config from '../config'; // Assuming config file is available

const AIInsights = () => {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const [insights, setInsights] = useState({
    harmonyScore: { overall: 0 },
    taskIntelligence: { completion: 0, weekly: 0 },
    spendingIntelligence: { total: 0, average: 0, categories: {} },
    predictions: {},
    insights: [],
    aiLearning: {
      personalizationLevel: 0,
      totalInteractions: 0,
      qualityScore: 0,
      learnedPreferences: {},
      adaptations: []
    }
  });


  useEffect(() => {
    if (isAuthenticated && user) {
      fetchComprehensiveData();
    }
  }, [isAuthenticated, user]);

  const fetchComprehensiveData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch real data from multiple sources
      const [insightsData, predictiveData, taskSuggestions] = await Promise.all([
        AIHelper.getRealtimeInsights(),
        AIHelper.getPredictiveAnalytics('month'),
        AIHelper.getTaskSuggestions(user?.id, { area: 'general' })
      ]);

      if (insightsData) {
        setAnalyticsData(insightsData);
      }

      if (predictiveData) {
        setPredictions(predictiveData);
      }

      // Fetch AI learning insights
      const token = localStorage.getItem('token');
      const learningResponse = await fetch(`${config.API_BASE_URL}/ai-learning/insights`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (learningResponse.ok) {
        const learningData = await learningResponse.json();
        setInsights(prev => ({
          ...prev,
          aiLearning: learningData.data
        }));
      } else {
        // Handle error if learning data fetch fails, but don't block other data
        console.error('Failed to fetch AI learning insights:', learningResponse.statusText);
      }


    } catch (error) {
      console.error('Error fetching AI insights:', error);
      setError('Failed to load AI insights. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await AIHelper.refreshAnalytics();
    await fetchComprehensiveData();
    setRefreshing(false);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center text-white"
        >
          <div className="text-6xl mb-4">🔐</div>
          <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
          <p className="text-gray-300 mb-8">Please sign in to access AI Command Center</p>
          <button
            onClick={() => window.location.href = '/login'}
            className="bg-gradient-to-r from-purple-600 to-blue-600 px-8 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-blue-700 transition-all duration-300"
          >
            Sign In
          </button>
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-white"
        >
          <div className="w-16 h-16 mx-auto mb-6 relative">
            <div className="w-16 h-16 border-4 border-purple-300 rounded-full"></div>
            <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
          </div>
          <h3 className="text-xl font-semibold mb-2">Loading AI Command Center</h3>
          <p className="text-gray-300">Analyzing your data with artificial intelligence...</p>
        </motion.div>
      </div>
    );
  }

  const StatCard = ({ title, value, subtitle, icon, color, trend }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-gray-300 text-sm font-medium">{title}</p>
          <p className={`text-3xl font-bold ${color}`}>{value}</p>
          {subtitle && <p className="text-gray-400 text-xs mt-1">{subtitle}</p>}
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
      {trend && (
        <div className={`flex items-center text-sm ${trend > 0 ? 'text-green-400' : 'text-red-400'}`}>
          <span className="mr-1">{trend > 0 ? '↗' : '↘'}</span>
          <span>{Math.abs(trend)}% from last week</span>
        </div>
      )}
    </motion.div>
  );

  const ActionButton = ({ onClick, icon, label, description, color, loading = false }) => (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      disabled={loading}
      className={`w-full p-4 rounded-xl text-left transition-all duration-300 border border-white/20 hover:border-white/30 ${color} ${
        loading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/5'
      }`}
    >
      <div className="flex items-center space-x-3">
        <span className="text-2xl">{loading ? '⏳' : icon}</span>
        <div className="flex-1">
          <p className="text-white font-semibold">{label}</p>
          <p className="text-gray-300 text-sm">{description}</p>
        </div>
      </div>
    </motion.button>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center">
                <span className="text-white text-2xl">🧠</span>
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white">AI Command Center</h1>
                <p className="text-gray-300 text-lg">Harness the power of artificial intelligence for your household</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="text-right">
                <p className="text-gray-300 text-sm">Last Updated</p>
                <p className="text-white text-sm font-semibold">
                  {new Date().toLocaleTimeString()}
                </p>
              </div>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl transition-all duration-300 border border-white/20"
              >
                {refreshing ? '🔄' : '↻'} Refresh
              </button>
            </div>
          </div>
        </motion.div>

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-red-500/20 border border-red-500/30 rounded-2xl p-6 mb-8"
          >
            <div className="flex items-center">
              <span className="text-2xl mr-4">⚠️</span>
              <div>
                <p className="text-red-300 font-semibold">Error Loading AI Data</p>
                <p className="text-red-200 text-sm">{error}</p>
                <button
                  onClick={fetchComprehensiveData}
                  className="text-red-200 text-sm underline mt-2 hover:text-red-100"
                >
                  Try Again
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Real-time Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="AI Harmony Score"
            value={`${analyticsData?.harmonyScore?.overall || 0}%`}
            icon="🎯"
            color="text-purple-400"
            trend={5}
          />
          <StatCard
            title="Smart Predictions"
            value={Object.keys(predictions?.predictions || {}).length || 0}
            subtitle="Active forecasts"
            icon="🔮"
            color="text-blue-400"
            trend={12}
          />
          <StatCard
            title="Efficiency Gain"
            value={`${analyticsData?.taskIntelligence?.completion || 0}%`}
            subtitle="Task completion rate"
            icon="⚡"
            color="text-yellow-400"
            trend={8}
          />
          <StatCard
            title="AI Actions"
            value={analyticsData?.insights?.length || 0}
            subtitle="Recommendations available"
            icon="🤖"
            color="text-green-400"
            trend={15}
          />
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 bg-white/5 backdrop-blur-lg rounded-2xl p-2 border border-white/10">
          {[
            { id: 'overview', label: 'AI Overview', icon: '🤖' },
            { id: 'tasks', label: 'Smart Tasks', icon: '🎯' },
            { id: 'expenses', label: 'Expense AI', icon: '💰' },
            { id: 'predictions', label: 'Predictions', icon: '🔮' },
            { id: 'automation', label: 'Automation', icon: '⚡' }
          ].map(tab => (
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
              <span className="hidden sm:inline">{tab.label}</span>
            </motion.button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-8"
            >
              {/* AI Insights */}
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <h3 className="text-xl font-bold text-white mb-6 flex items-center space-x-3">
                  <span>🧠</span>
                  <span>Smart Insights</span>
                </h3>

                <div className="space-y-4">
                  {analyticsData?.insights?.length > 0 ? (
                    analyticsData.insights.map((insight, index) => (
                      <div key={index} className="bg-white/5 rounded-lg p-4 border-l-4 border-purple-500">
                        <p className="text-purple-200 text-sm">{insight}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <span className="text-4xl mb-3 block">📊</span>
                      <p className="text-gray-300">AI is analyzing your patterns...</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <h3 className="text-xl font-bold text-white mb-6 flex items-center space-x-3">
                  <span>⚡</span>
                  <span>Quick Actions</span>
                </h3>

                <div className="space-y-4">
                  <ActionButton
                    icon="🎯"
                    label="Generate Smart Task Suggestions"
                    description="AI-powered task recommendations based on your patterns"
                    color="bg-blue-500/20"
                    onClick={() => setActiveTab('tasks')}
                  />
                  <ActionButton
                    icon="📊"
                    label="Run Expense Pattern Analysis"
                    description="Analyze spending habits and get optimization tips"
                    color="bg-purple-500/20"
                    onClick={() => setActiveTab('expenses')}
                  />
                  <ActionButton
                    icon="⚡"
                    label="Optimize Household Operations"
                    description="Streamline workflows with AI automation"
                    color="bg-green-500/20"
                    onClick={() => setActiveTab('automation')}
                  />
                  <ActionButton
                    icon="🔄"
                    label="Refresh AI Analysis"
                    description="Update insights with latest data"
                    color="bg-orange-500/20"
                    onClick={handleRefresh}
                    loading={refreshing}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'tasks' && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-4">🎯 AI Task Intelligence</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-blue-300">Performance Metrics</h4>
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-gray-200 text-sm mb-2">Completion Rate</p>
                    <p className="text-2xl font-bold text-blue-400">
                      {analyticsData?.taskIntelligence?.completion || 0}%
                    </p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-gray-200 text-sm mb-2">Weekly Progress</p>
                    <p className="text-2xl font-bold text-green-400">
                      {analyticsData?.taskIntelligence?.weekly || 0}%
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-purple-300">AI Recommendations</h4>
                  <div className="space-y-3">
                    <div className="bg-white/5 rounded-lg p-3">
                      <p className="text-purple-200 text-sm">Focus on morning productivity windows for better efficiency</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3">
                      <p className="text-purple-200 text-sm">Break large tasks into 25-minute focused sessions</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'expenses' && (
            <motion.div
              key="expenses"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-4">💰 AI Expense Intelligence</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-purple-300">Spending Patterns</h4>
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-gray-200 text-sm mb-2">Total Spending</p>
                    <p className="text-2xl font-bold text-green-400">
                      ${analyticsData?.spendingIntelligence?.total || 0}
                    </p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-gray-200 text-sm mb-2">Average per Transaction</p>
                    <p className="text-2xl font-bold text-blue-400">
                      ${analyticsData?.spendingIntelligence?.average || 0}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-blue-300">Smart Optimizations</h4>
                  <div className="space-y-3">
                    <div className="bg-white/5 rounded-lg p-3">
                      <p className="text-blue-200 text-sm">Consider bulk purchasing for grocery items to save 15%</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3">
                      <p className="text-blue-200 text-sm">Peak spending detected on weekends - plan ahead</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'predictions' && (
            <motion.div
              key="predictions"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-4">🔮 Predictive Analytics</h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400">
                    {predictions?.accuracy || 94}%
                  </div>
                  <div className="text-sm text-gray-400">Prediction Accuracy</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400">
                    {predictions?.efficiency || 87}%
                  </div>
                  <div className="text-sm text-gray-400">Model Efficiency</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-400">
                    {predictions?.confidence || 92}%
                  </div>
                  <div className="text-sm text-gray-400">Confidence Level</div>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="text-lg font-semibold text-purple-300 mb-4">🤖 AI Insights</h4>
                {predictions?.insights?.map((insight, index) => (
                  <div key={index} className="bg-white bg-opacity-5 rounded-lg p-3 border-l-4 border-purple-500 mb-3">
                    <p className="text-purple-200 text-sm">{insight}</p>
                  </div>
                )) || (
                  <div className="text-center py-8">
                    <span className="text-4xl mb-3 block">🔮</span>
                    <p className="text-gray-300">AI predictions will appear here as data accumulates</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'automation' && (
            <motion.div
              key="automation"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-4">⚡ Smart Automation</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-lg font-semibold text-yellow-300 mb-4">Available Automations</h4>
                  <div className="space-y-3">
                    <div className="bg-white/5 rounded-lg p-4 border border-yellow-500/30">
                      <h5 className="font-semibold text-white mb-2">🔄 Auto Task Assignment</h5>
                      <p className="text-gray-300 text-sm">Automatically assign tasks based on member availability and skills</p>
                      <button className="mt-3 bg-yellow-500/20 text-yellow-300 px-3 py-1 rounded-lg text-sm">
                        Enable
                      </button>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4 border border-blue-500/30">
                      <h5 className="font-semibold text-white mb-2">📊 Expense Categorization</h5>
                      <p className="text-gray-300 text-sm">Smart categorization of expenses using AI pattern recognition</p>
                      <button className="mt-3 bg-blue-500/20 text-blue-300 px-3 py-1 rounded-lg text-sm">
                        Enable
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-green-300 mb-4">Active Automations</h4>
                  <div className="space-y-3">
                    <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/30">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-white">✅ Smart Notifications</h5>
                        <span className="text-green-400 text-sm">Active</span>
                      </div>
                      <p className="text-gray-300 text-sm">AI-powered notification timing based on your activity patterns</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'learning' && (
            <motion.div
              key="learning"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
            >
              <h2 className="text-2xl font-bold text-gray-800 mb-6">🧠 AI Learning & Evolution</h2>

              {/* Learning Progress Overview */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-200">
                <h3 className="text-lg font-semibold text-blue-800 mb-4 flex items-center">
                  <span className="mr-2">📊</span>
                  Learning Progress
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600">
                      {insights.aiLearning.personalizationLevel}%
                    </div>
                    <div className="text-sm text-blue-700">Personalization</div>
                    <div className="mt-2 bg-blue-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                        style={{ width: `${insights.aiLearning.personalizationLevel}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="text-3xl font-bold text-indigo-600">
                      {insights.aiLearning.totalInteractions}
                    </div>
                    <div className="text-sm text-indigo-700">Conversations</div>
                    <div className="text-xs text-indigo-600 mt-1">Learning from each interaction</div>
                  </div>

                  <div className="text-center">
                    <div className="text-3xl font-bold text-purple-600">
                      {(insights.aiLearning.qualityScore * 20).toFixed(1)}/10
                    </div>
                    <div className="text-sm text-purple-700">Quality Score</div>
                    <div className="text-xs text-purple-600 mt-1">Based on user feedback</div>
                  </div>
                </div>
              </div>

              {/* Learned Preferences */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-lg">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="mr-2">🎯</span>
                    Learned Preferences
                  </h3>
                  <div className="space-y-3">
                    {Object.entries(insights.aiLearning.learnedPreferences).map(([pref, count]) => (
                      <div key={pref} className="flex justify-between items-center">
                        <span className="text-gray-700 capitalize">{pref.replace('_', ' ')}</span>
                        <div className="flex items-center space-x-2">
                          <div className="bg-gray-200 rounded-full h-2 w-16">
                            <div
                              className="bg-blue-500 h-2 rounded-full"
                              style={{ width: `${Math.min(100, count * 10)}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600">{count}</span>
                        </div>
                      </div>
                    ))}
                    {Object.keys(insights.aiLearning.learnedPreferences).length === 0 && (
                      <p className="text-gray-500 text-sm">Start chatting with AI to build preferences!</p>
                    )}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-lg">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="mr-2">⚡</span>
                    Active Adaptations
                  </h3>
                  <div className="space-y-3">
                    {insights.aiLearning.adaptations.map((adaptation, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-700 text-sm">{adaptation}</span>
                      </div>
                    ))}
                    {insights.aiLearning.adaptations.length === 0 && (
                      <p className="text-gray-500 text-sm">AI will adapt as you interact more!</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Evolution Timeline */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-200">
                <h3 className="text-lg font-semibold text-purple-800 mb-4 flex items-center">
                  <span className="mr-2">🌟</span>
                  AI Evolution Journey
                </h3>

                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      ✓
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">Initial Learning Phase</div>
                      <div className="text-sm text-gray-600">AI has learned basic household patterns</div>
                    </div>
                  </div>

                  <div className={`flex items-center space-x-4 ${insights.aiLearning.totalInteractions >= 10 ? 'opacity-100' : 'opacity-40'}`}>
                    <div className={`w-8 h-8 ${insights.aiLearning.totalInteractions >= 10 ? 'bg-blue-500' : 'bg-gray-300'} rounded-full flex items-center justify-center text-white text-sm font-bold`}>
                      {insights.aiLearning.totalInteractions >= 10 ? '✓' : '2'}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">Preference Adaptation</div>
                      <div className="text-sm text-gray-600">AI adapts responses to your communication style</div>
                    </div>
                  </div>

                  <div className={`flex items-center space-x-4 ${insights.aiLearning.totalInteractions >= 25 ? 'opacity-100' : 'opacity-40'}`}>
                    <div className={`w-8 h-8 ${insights.aiLearning.totalInteractions >= 25 ? 'bg-purple-500' : 'bg-gray-300'} rounded-full flex items-center justify-center text-white text-sm font-bold`}>
                      {insights.aiLearning.totalInteractions >= 25 ? '✓' : '3'}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">Predictive Intelligence</div>
                      <div className="text-sm text-gray-600">AI predicts your needs and provides proactive suggestions</div>
                    </div>
                  </div>

                  <div className={`flex items-center space-x-4 ${insights.aiLearning.totalInteractions >= 50 ? 'opacity-100' : 'opacity-40'}`}>
                    <div className={`w-8 h-8 ${insights.aiLearning.totalInteractions >= 50 ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-gray-300'} rounded-full flex items-center justify-center text-white text-sm font-bold`}>
                      {insights.aiLearning.totalInteractions >= 50 ? '🌟' : '4'}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">Advanced Personalization</div>
                      <div className="text-sm text-gray-600">AI becomes your personalized household intelligence</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AIInsights;