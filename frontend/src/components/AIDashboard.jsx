
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const AIDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      fetchAnalytics();
    }
  }, [isAuthenticated]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch('/api/ai/analytics', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAnalyticsData(data.analytics);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch analytics');
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setError('Failed to load AI insights');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchAnalytics();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view AI insights</div>
          <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">AI Dashboard</h1>
            <p className="text-gray-400 mt-2">Artificial Intelligence insights for your group</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white px-4 py-2 rounded-lg transition-colors"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {error && (
          <div className="bg-red-600 text-white p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="text-white text-xl">Loading AI insights...</div>
          </div>
        ) : (
          <>
            {analyticsData && (
              <div className="grid gap-6">
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-bold text-white mb-4">📊 Performance Insights</h2>
                  <div className="space-y-4">
                    {analyticsData.insights?.map((insight, index) => (
                      <div key={index} className="bg-gray-700 p-4 rounded-lg">
                        <p className="text-gray-300">{insight.text}</p>
                        <span className="text-sm text-gray-500">
                          Confidence: {Math.round(insight.confidence * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-bold text-white mb-4">🎯 Recommendations</h2>
                  <div className="space-y-3">
                    {analyticsData.recommendations?.map((rec, index) => (
                      <div key={index} className="bg-purple-900/20 border border-purple-700 p-4 rounded-lg">
                        <p className="text-purple-200">{rec.text}</p>
                        <span className="text-sm text-purple-400">
                          Priority: {rec.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {!analyticsData && !loading && (
          <div className="bg-gray-800 rounded-lg p-6 text-center">
            <p className="text-gray-400">No analytics data available. Start creating tasks and expenses to see AI insights!</p>
            <button 
              onClick={handleRefresh}
              className="mt-4 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded transition-colors"
            >
              Refresh Data
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIDashboard;
