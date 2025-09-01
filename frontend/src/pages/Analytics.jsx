import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { ErrorState, SkeletonLoader } from '../components/ErrorBoundary';
import { CheckSquare, Target, DollarSign, Users, Brain } from 'lucide-react';
import api from '../api/api';

const Analytics = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    tasks: { total: 0, completed: 0, overdue: 0, completionRate: 0 },
    expenses: { total: 0, thisMonth: 0, avgPerMonth: 0 },
    team: { members: 0, activeMembers: 0, efficiency: 0 }
  });
  const [timeRange, setTimeRange] = useState('month'); // week, month, quarter, year

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [tasksRes, expensesRes, teamRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/expenses'),
        api.get('/group/users')
      ]);

      const tasks = tasksRes.data.tasks || [];
      const expenses = expensesRes.data.expenses || [];
      const members = teamRes.data.users || [];

      // Calculate task stats
      const completedTasks = tasks.filter(t => t.status === 'completed');
      const overdueTasks = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date());
      const completionRate = tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0;

      // Calculate expense stats
      const currentMonth = new Date().getMonth();
      const thisMonthExpenses = expenses.filter(e => 
        new Date(e.created_at).getMonth() === currentMonth
      );
      const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
      const thisMonthTotal = thisMonthExpenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

      setStats({
        tasks: {
          total: tasks.length,
          completed: completedTasks.length,
          overdue: overdueTasks.length,
          completionRate: Math.round(completionRate)
        },
        expenses: {
          total: totalExpenses,
          thisMonth: thisMonthTotal,
          avgPerMonth: totalExpenses / Math.max(1, new Set(expenses.map(e => new Date(e.created_at).getMonth())).size)
        },
        team: {
          members: members.length,
          activeMembers: members.filter(m => m.last_active && 
            new Date(m.last_active) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          ).length,
          efficiency: Math.round(completionRate)
        }
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <SkeletonLoader count={6} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <ErrorState 
            title="Unable to load analytics"
            message={error}
            onRetry={loadAnalytics}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 mb-1">Analytics</h1>
              <p className="text-slate-600 text-sm">Track your team's performance and spending patterns</p>
            </div>
            <div className="flex bg-slate-100 rounded-lg p-1">
              {[
                { key: 'week', label: 'Week' },
                { key: 'month', label: 'Month' },
                { key: 'quarter', label: 'Quarter' },
                { key: 'year', label: 'Year' }
              ].map((range) => (
                <button
                  key={range.key}
                  onClick={() => setTimeRange(range.key)}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                    timeRange === range.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <CheckSquare className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-2xl font-bold text-slate-800">{stats.tasks.total}</span>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">Total Tasks</h3>
            <p className="text-sm text-slate-600">{stats.tasks.completed} completed</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Target className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-2xl font-bold text-slate-800">{stats.tasks.completionRate}%</span>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">Completion Rate</h3>
            <p className="text-sm text-slate-600">Team efficiency</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-2xl font-bold text-slate-800">${stats.expenses.thisMonth.toFixed(0)}</span>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">This Month</h3>
            <p className="text-sm text-slate-600">Group expenses</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-orange-600" />
              </div>
              <span className="text-2xl font-bold text-slate-800">{stats.team.activeMembers}/{stats.team.members}</span>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">Active Members</h3>
            <p className="text-sm text-slate-600">This week</p>
          </motion.div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Task Performance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Task Performance</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Completed</span>
                <div className="flex items-center gap-3">
                  <div className="w-32 bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${(stats.tasks.completed / Math.max(stats.tasks.total, 1)) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-slate-800">{stats.tasks.completed}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">In Progress</span>
                <div className="flex items-center gap-3">
                  <div className="w-32 bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-yellow-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${((stats.tasks.total - stats.tasks.completed - stats.tasks.overdue) / Math.max(stats.tasks.total, 1)) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-slate-800">{stats.tasks.total - stats.tasks.completed - stats.tasks.overdue}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Overdue</span>
                <div className="flex items-center gap-3">
                  <div className="w-32 bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-red-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${(stats.tasks.overdue / Math.max(stats.tasks.total, 1)) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-slate-800">{stats.tasks.overdue}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Expense Trends */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Expense Overview</h3>
            <div className="space-y-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-slate-800 mb-1">${stats.expenses.total.toFixed(0)}</div>
                <div className="text-sm text-slate-600">Total Spent</div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <div className="text-lg font-semibold text-slate-800">${stats.expenses.thisMonth.toFixed(0)}</div>
                  <div className="text-xs text-slate-600">This Month</div>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <div className="text-lg font-semibold text-slate-800">${stats.expenses.avgPerMonth.toFixed(0)}</div>
                  <div className="text-xs text-slate-600">Avg/Month</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* AI Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 border border-blue-200/50"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800">AI Insights</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/50 rounded-xl p-4">
              <div className="text-sm font-medium text-slate-800 mb-2">Team Performance</div>
              <div className="text-xs text-slate-600">
                {stats.tasks.completionRate >= 80 
                  ? "Excellent performance. Your team is highly productive."
                  : stats.tasks.completionRate >= 60
                  ? "Good progress. Consider setting clearer deadlines."
                  : "Room for improvement. Try breaking tasks into smaller chunks."
                }
              </div>
            </div>
            <div className="bg-white/50 rounded-xl p-4">
              <div className="text-sm font-medium text-slate-800 mb-2">Spending Pattern</div>
              <div className="text-xs text-slate-600">
                {stats.expenses.thisMonth > stats.expenses.avgPerMonth * 1.2
                  ? "Higher spending this month. Review recent expenses."
                  : stats.expenses.thisMonth < stats.expenses.avgPerMonth * 0.8
                  ? "Lower spending this month. Great job saving."
                  : "Spending is consistent with your average."
                }
              </div>
            </div>
            <div className="bg-white/50 rounded-xl p-4">
              <div className="text-sm font-medium text-slate-800 mb-2">Team Engagement</div>
              <div className="text-xs text-slate-600">
                {stats.team.activeMembers / stats.team.members >= 0.8
                  ? "High engagement. Everyone's participating."
                  : stats.team.activeMembers / stats.team.members >= 0.5
                  ? "Good participation. Encourage inactive members."
                  : "Low engagement. Consider team check-ins."
                }
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Analytics;