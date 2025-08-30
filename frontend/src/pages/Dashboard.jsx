import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { expenseAPI } from '../api/api';

const Dashboard = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const [dataLoading, setDataLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalExpenses: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [error, setError] = useState('');

  // Placeholder for setDashboardData and setLoading, as they are not defined in the original snippet but used in the changes.
  // Assuming they are meant to manage the dashboard's overall state.
  const [dashboardData, setDashboardData] = useState({});
  const [isLoading, setLoading] = useState(true); // Renamed from loading to avoid conflict with useAuth's loading

  useEffect(() => {
    const fetchDashboardData = async () => {
      // Removed the check for 'user' here as it's handled by the outer useEffect dependency and the initial loading state.
      // The original code intended to fetch when isAuthenticated and user are available.
      if (!isAuthenticated || !user) {
        // If not authenticated or user data is not available, set loading to false and potentially clear data/error.
        setLoading(false);
        return;
      }

      try {
        setLoading(true); // Use the local setLoading state
        setError('');

        // Fetch tasks data
        const tasksResponse = await fetch('/api/tasks', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });

        // Fetch expenses data
        const expensesResponse = await fetch('/api/expenses', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });

        let tasks = [];
        let expenses = [];

        if (tasksResponse.ok) {
          const tasksData = await tasksResponse.json();
          tasks = tasksData.tasks || tasksData || [];
        } else {
          console.error('Failed to fetch tasks:', tasksResponse.status, tasksResponse.statusText);
          const errorText = await tasksResponse.text();
          console.error('Tasks error response:', errorText);
        }

        if (expensesResponse.ok) {
          const expensesData = await expensesResponse.json();
          expenses = expensesData.expenses || expensesData || [];
        } else {
          console.error('Failed to fetch expenses:', expensesResponse.status, expensesResponse.statusText);
          const errorText = await expensesResponse.text();
          console.error('Expenses error response:', errorText);
        }

        // Calculate dashboard metrics
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(task => task.status === 'completed').length;
        const pendingTasks = tasks.filter(task => task.status === 'pending').length;
        const totalExpenses = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0); // Ensure amount is treated as number

        setStats({
          totalTasks: totalTasks,
          completedTasks: completedTasks,
          pendingTasks: pendingTasks,
          totalExpenses: totalExpenses
        });

        // Generate recent activity
        const activity = [];

        // Add recent tasks
        tasks.slice(0, 3).forEach(task => {
          activity.push({
            id: `task-${task.id}`,
            type: 'task',
            message: `Task "${task.title}" ${task.status === 'completed' ? 'was completed' : 'is pending'}`,
            timestamp: task.created_at,
            status: task.status
          });
        });

        // Add recent expenses
        expenses.slice(0, 3).forEach(expense => {
          activity.push({
            id: `expense-${expense.id}`,
            type: 'expense',
            message: `New expense: ${expense.description} $${parseFloat(expense.amount).toFixed(2)}`,
            timestamp: expense.created_at,
            status: 'expense'
          });
        });

        // Sort by timestamp
        activity.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setRecentActivity(activity.slice(0, 5));


      } catch (error) {
        console.error('Dashboard fetch error:', error);
        setError('Failed to load dashboard data');
        // Set default data to prevent UI breaking
        setStats({
          totalTasks: 0,
          completedTasks: 0,
          pendingTasks: 0,
          totalExpenses: 0
        });
        setRecentActivity([]);
      } finally {
        setDataLoading(false); // Use original setDataLoading
        setLoading(false); // Use local setLoading
      }
    };

    // Only call if isAuthenticated and user are true
    if (isAuthenticated && user) {
      fetchDashboardData();
    } else {
      // If not authenticated or user not loaded, ensure loading states are properly managed
      setDataLoading(false);
      setLoading(false);
    }
  }, [isAuthenticated, user]); // Dependencies ensure this runs when auth state changes

  // If useAuth is loading, show loading indicator
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // If not authenticated after loading, show login prompt
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view dashboard</div>
          <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  // Render the dashboard content
  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Welcome back, {user.name}! 👋
          </h1>
          <p className="text-gray-300 text-lg">Here's what's happening in your group today</p>
          {user.group_code && (
            <p className="text-gray-400 text-sm">Group: {user.group_code}</p>
          )}
        </div>

        {error && (
          <div className="bg-red-600 text-white p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Total Tasks</h3>
            <p className="text-3xl font-bold">
              {dataLoading ? '...' : stats.totalTasks}
            </p>
          </div>

          <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Completed</h3>
            <p className="text-3xl font-bold">
              {dataLoading ? '...' : stats.completedTasks}
            </p>
          </div>

          <div className="bg-gradient-to-r from-yellow-600 to-yellow-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Pending</h3>
            <p className="text-3xl font-bold">
              {dataLoading ? '...' : stats.pendingTasks}
            </p>
          </div>

          <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6 rounded-lg text-white">
            <h3 className="text-sm font-medium opacity-90">Total Expenses</h3>
            <p className="text-3xl font-bold">
              ${dataLoading ? '...' : stats.totalExpenses.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <a
              href="/create-task"
              className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              📝 Create Task
            </a>
            <a
              href="/expenses"
              className="bg-green-600 hover:bg-green-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              💰 Add Expense
            </a>
            <a
              href="/analytics"
              className="bg-purple-600 hover:bg-purple-700 text-white p-4 rounded-lg text-center transition-colors"
            >
              📊 View Analytics
            </a>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Recent Activity</h2>
          {dataLoading ? (
            <div className="text-gray-400">Loading activity...</div>
          ) : recentActivity.length === 0 ? (
            <div className="text-gray-400">No recent activity</div>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-center text-gray-300">
                  <div className={`w-2 h-2 rounded-full mr-3 ${
                    activity.status === 'completed' ? 'bg-green-500' :
                    activity.status === 'expense' ? 'bg-blue-500' :
                    activity.status === 'pending' ? 'bg-yellow-500' : 'bg-gray-500'
                  }`}></div>
                  <span>{activity.message}</span>
                  <span className="text-gray-500 text-sm ml-auto">
                    {new Date(activity.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;