import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
// import { useAuth } from '../contexts/AuthContext';

const PredictiveAnalytics = () => {
  // const { token, isAuthenticated } = useAuth();
  const token = 'demo-token';
  const isAuthenticated = true;
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('week');

  const fetchPredictions = React.useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/ai-analytics/predictions?range=${timeRange}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setPredictions(data);
    } catch (error) {
      console.error('Error fetching predictions:', error);
    } finally {
      setLoading(false);
    }
  }, [timeRange, token]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchPredictions();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, token, fetchPredictions]);

  if (loading) {
    return (
      <div className="glass rounded-xl p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-600 rounded w-1/3"></div>
          <div className="h-32 bg-gray-600 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      className="glass rounded-xl p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-white">🔮 Predictive Analytics</h3>
        <select 
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="input-base text-sm"
        >
          <option value="week">Next Week</option>
          <option value="month">Next Month</option>
          <option value="quarter">Next Quarter</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Completion Prediction */}
        <div className="bg-white bg-opacity-5 rounded-lg p-4">
          <h4 className="text-lg font-semibold text-blue-300 mb-3">📈 Task Completion Forecast</h4>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={predictions?.taskForecast || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="date" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(31, 41, 55, 0.9)', 
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px'
                }} 
              />
              <Area 
                type="monotone" 
                dataKey="predicted" 
                stroke="#3B82F6" 
                fill="rgba(59, 130, 246, 0.3)" 
              />
              <Area 
                type="monotone" 
                dataKey="confidence" 
                stroke="#10B981" 
                fill="rgba(16, 185, 129, 0.2)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Expense Prediction */}
        <div className="bg-white bg-opacity-5 rounded-lg p-4">
          <h4 className="text-lg font-semibold text-green-300 mb-3">💰 Expense Forecasting</h4>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={predictions?.expenseForecast || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="date" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(31, 41, 55, 0.9)', 
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px'
                }} 
              />
              <Line 
                type="monotone" 
                dataKey="predicted" 
                stroke="#10B981" 
                strokeWidth={2}
                dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AI Insights */}
      <div className="mt-6 space-y-3">
        <h4 className="text-lg font-semibold text-purple-300">🤖 AI Insights</h4>
        {predictions?.insights?.map((insight, index) => (
          <motion.div
            key={index}
            className="bg-white bg-opacity-5 rounded-lg p-3 border-l-4 border-purple-500"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <p className="text-purple-200 text-sm">{insight}</p>
          </motion.div>
        ))}
      </div>

      {/* Performance Metrics */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-400">{predictions?.accuracy || '94'}%</div>
          <div className="text-sm text-gray-400">Prediction Accuracy</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-400">{predictions?.efficiency || '87'}%</div>
          <div className="text-sm text-gray-400">Model Efficiency</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-yellow-400">{predictions?.confidence || '91'}%</div>
          <div className="text-sm text-gray-400">Confidence Score</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-400">{predictions?.improvements || '12'}%</div>
          <div className="text-sm text-gray-400">Weekly Improvement</div>
        </div>
      </div>
    </motion.div>
  );
};

export default PredictiveAnalytics;