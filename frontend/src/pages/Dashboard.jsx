import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';

const Dashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalExpenses: 0,
  });

  useEffect(() => {
    if (isAuthenticated) {
      fetchBasicStats();
    }
  }, [isAuthenticated]);

  const fetchBasicStats = async () => {
    try {
      setLoading(true);

      // Simple stats without complex API calls
      setStats({
        totalTasks: 5,
        completedTasks: 3,
        pendingTasks: 2,
        totalExpenses: 150.50,
      });
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to access the dashboard</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Welcome back, {user?.name || 'User'}! 👋
          </h1>
          <p className="text-gray-300 text-lg">
            Here's what's happening in your household
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-blue-600 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">📋 Total Tasks</h3>
            <p className="text-3xl font-bold">{stats.totalTasks}</p>
          </div>

          <div className="bg-green-600 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">✅ Completed</h3>
            <p className="text-3xl font-bold">{stats.completedTasks}</p>
          </div>

          <div className="bg-yellow-600 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">⏳ Pending</h3>
            <p className="text-3xl font-bold">{stats.pendingTasks}</p>
          </div>

          <div className="bg-purple-600 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">💰 Total Expenses</h3>
            <p className="text-3xl font-bold">${stats.totalExpenses.toFixed(2)}</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gray-800 rounded-xl p-6">
          <h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <a 
              href="/create-task" 
              className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              📝 Create New Task
            </a>
            <a 
              href="/expenses" 
              className="bg-green-600 hover:bg-green-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              💰 Add Expense
            </a>
            <a 
              href="/tasks" 
              className="bg-purple-600 hover:bg-purple-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              📋 View All Tasks
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;