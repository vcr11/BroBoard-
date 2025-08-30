
import React from 'react';
// import { useAuth } from '../contexts/AuthContext';

const Analytics = () => {
  // const { isAuthenticated } = useAuth();
  const isAuthenticated = true;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view analytics</div>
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
          <h1 className="text-4xl font-bold text-white mb-4">📊 Analytics Dashboard</h1>
          <p className="text-gray-300 text-lg">Track your group's performance and insights</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Task Analytics */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-4">Task Performance</h2>
            <div className="space-y-4">
              <div className="flex justify-between text-gray-300">
                <span>Completion Rate</span>
                <span className="text-green-400 font-bold">75%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{width: '75%'}}></div>
              </div>
              
              <div className="flex justify-between text-gray-300">
                <span>Average Time to Complete</span>
                <span className="text-blue-400 font-bold">2.3 days</span>
              </div>
              
              <div className="flex justify-between text-gray-300">
                <span>Tasks This Week</span>
                <span className="text-purple-400 font-bold">12</span>
              </div>
            </div>
          </div>

          {/* Expense Analytics */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-4">Expense Insights</h2>
            <div className="space-y-4">
              <div className="flex justify-between text-gray-300">
                <span>Total This Month</span>
                <span className="text-green-400 font-bold">$567.89</span>
              </div>
              
              <div className="flex justify-between text-gray-300">
                <span>Average per Person</span>
                <span className="text-blue-400 font-bold">$189.30</span>
              </div>
              
              <div className="flex justify-between text-gray-300">
                <span>Most Expensive Category</span>
                <span className="text-purple-400 font-bold">Groceries</span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Placeholder */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Trends & Charts</h2>
          <div className="bg-gray-700 rounded-lg h-64 flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl mb-4">📈</div>
              <p className="text-gray-300">Interactive charts coming soon!</p>
              <p className="text-gray-400 text-sm mt-2">Task completion, expense trends, and more</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
