import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const Analytics = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to view analytics</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">📊 Analytics</h1>
          <p className="text-gray-300 text-lg">View your group's performance overview</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Task Analytics */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-4">Task Statistics</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Total Tasks</span>
                <span className="text-blue-400 font-bold text-xl">5</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Completed</span>
                <span className="text-green-400 font-bold text-xl">3</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Pending</span>
                <span className="text-yellow-400 font-bold text-xl">2</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Completion Rate</span>
                <span className="text-purple-400 font-bold text-xl">60%</span>
              </div>
            </div>
          </div>

          {/* Expense Analytics */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-4">Expense Statistics</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Total Expenses</span>
                <span className="text-red-400 font-bold text-xl">$150.50</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">This Month</span>
                <span className="text-orange-400 font-bold text-xl">$75.25</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;