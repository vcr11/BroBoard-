
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import AIHelper from '../utils/aiHelper';

const AIWidget = () => {
  const { user } = useAuth();
  const [aiInsights, setAiInsights] = useState([]);
  const [aiScore, setAiScore] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAIInsights();
  }, [user]);

  const fetchAIInsights = async () => {
    try {
      setLoading(true);
      const insights = await AIHelper.getRealtimeInsights();
      const score = AIHelper.calculateAIScore(insights);
      
      setAiScore(score);
      setAiInsights([
        AIHelper.formatAIInsight('Your task completion is trending upward', 'success'),
        AIHelper.formatAIInsight('Consider optimizing grocery expenses', 'expense'),
        AIHelper.formatAIInsight('High-priority tasks need attention', 'warning')
      ]);
    } catch (error) {
      console.error('Error fetching AI insights:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-purple-900/50 to-blue-900/50 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-white flex items-center space-x-2">
          <span>🤖</span>
          <span>AI Assistant</span>
        </h3>
        <div className="text-right">
          <p className="text-xs text-gray-300">AI Score</p>
          <p className={`text-2xl font-bold ${
            aiScore >= 80 ? 'text-green-400' : 
            aiScore >= 60 ? 'text-yellow-400' : 'text-red-400'
          }`}>
            {aiScore}%
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin w-6 h-6 border-3 border-blue-500 border-t-transparent rounded-full"></div>
          <span className="text-gray-300 ml-3">AI analyzing...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {aiInsights.slice(0, 3).map((insight, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white/5 rounded-lg p-3 flex items-center space-x-3"
            >
              <span className="text-xl">{insight.icon}</span>
              <p className="text-gray-200 text-sm flex-1">{insight.message}</p>
            </motion.div>
          ))}
          
          <div className="pt-3 border-t border-white/10">
            <button
              onClick={() => window.location.href = '/ai-insights'}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-300 text-sm font-semibold"
            >
              Open AI Command Center →
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default AIWidget;
