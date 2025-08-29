
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';

const Analytics = () => {
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [taskStats, setTaskStats] = useState({
    total: 0,
    completed: 0,
    pending: 0
  });
  const [expenseStats, setExpenseStats] = useState({
    total: 0,
    thisMonth: 0
  });

  useEffect(() => {
    if (isAuthenticated) {
      fetchAnalytics();
    }
  }, [isAuthenticated]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      // Fetch basic task statistics
      const tasksResponse = await api.get('/tasks').catch(() => ({ data: [] }));
      const tasks = Array.isArray(tasksResponse.data) ? tasksResponse.data : [];

      const taskAnalytics = {
        total: tasks.length,
        completed: tasks.filter(t => t.status === 'completed').length,
        pending: tasks.filter(t => t.status !== 'completed').length
      };

      // Fetch basic expense statistics
      const expensesResponse = await api.get('/expense').catch(() => ({ data: [] }));
      const expenses = Array.isArray(expensesResponse.data) ? expensesResponse.data : [];

      const expenseAnalytics = {
        total: expenses.reduce((sum, e) => sum + (e.amount || 0), 0),
        thisMonth: expenses
          .filter(e => new Date(e.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
          .reduce((sum, e) => sum + (e.amount || 0), 0)
      };

      setTaskStats(taskAnalytics);
      setExpenseStats(expenseAnalytics);

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to view analytics</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">📊 Analytics</h1>
          <p className="text-gray-300 text-lg">Overview of your group's performance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Task Analytics */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-4">Task Statistics</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Total Tasks</span>
                <span className="text-blue-400 font-bold text-xl">{taskStats.total}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Completed</span>
                <span className="text-green-400 font-bold text-xl">{taskStats.completed}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Pending</span>
                <span className="text-yellow-400 font-bold text-xl">{taskStats.pending}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Completion Rate</span>
                <span className="text-purple-400 font-bold text-xl">
                  {taskStats.total > 0 ? Math.round((taskStats.completed / taskStats.total) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>

          {/* Expense Analytics */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-4">Expense Statistics</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Total Expenses</span>
                <span className="text-red-400 font-bold text-xl">${expenseStats.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">This Month</span>
                <span className="text-orange-400 font-bold text-xl">${expenseStats.thisMonth.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
