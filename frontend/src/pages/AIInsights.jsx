
import React from 'react';
// import { useAuth } from '../contexts/AuthContext';

const AIInsights = () => {
  // const { isAuthenticated } = useAuth();
  const isAuthenticated = true;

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
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">🧠 AI Insights</h1>
          <p className="text-gray-300 text-lg">Coming Soon - AI-powered insights for your group</p>
        </div>

        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">🚧</div>
          <h2 className="text-2xl font-bold text-white mb-4">Under Development</h2>
          <p className="text-gray-300 mb-6">
            We're working on bringing you intelligent insights about your group's patterns and behaviors.
          </p>
          <div className="space-y-2 text-gray-400">
            <p>• Task completion predictions</p>
            <p>• Expense optimization suggestions</p>
            <p>• Performance analytics</p>
            <p>• Smart recommendations</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIInsights;
