
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

const Analytics = () => {
  const { isAuthenticated } = useAuth();
  const [selectedTimeRange, setSelectedTimeRange] = useState('7d');
  const [selectedMetric, setSelectedMetric] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState(null);

  // Simulate data fetching
  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockData = {
        overview: {
          totalTasks: 147,
          completedTasks: 112,
          totalExpenses: 2840.67,
          activeMembers: 8,
          weeklyGrowth: 12.5,
          monthlyGrowth: 8.7,
          efficiency: 94.2,
          satisfaction: 4.8
        },
        taskMetrics: {
          completionRate: 76.2,
          avgCompletionTime: 2.4,
          tasksThisWeek: 23,
          tasksOverdue: 4,
          tasksByPriority: {
            high: 15,
            medium: 32,
            low: 18
          },
          weeklyTrend: [12, 19, 15, 23, 18, 27, 23]
        },
        expenseMetrics: {
          totalThisMonth: 2840.67,
          avgPerPerson: 355.08,
          largestExpense: 450.00,
          categories: {
            groceries: 1200.45,
            utilities: 680.22,
            entertainment: 520.15,
            transport: 340.85,
            other: 99.00
          },
          monthlyTrend: [2100, 2340, 2650, 2840]
        },
        teamMetrics: {
          mostActive: 'Alice Johnson',
          topPerformer: 'Bob Smith',
          teamEfficiency: 87.3,
          collaborationScore: 9.2,
          memberActivity: [
            { name: 'Alice', tasks: 28, expenses: 8, score: 96 },
            { name: 'Bob', tasks: 24, expenses: 12, score: 94 },
            { name: 'Carol', tasks: 22, expenses: 6, score: 88 },
            { name: 'David', tasks: 18, expenses: 10, score: 85 }
          ]
        }
      };
      
      setAnalyticsData(mockData);
      setLoading(false);
    };

    if (isAuthenticated) {
      fetchAnalytics();
    }
  }, [isAuthenticated, selectedTimeRange]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20"
        >
          <div className="text-white text-xl mb-4">🔒 Authentication Required</div>
          <p className="text-gray-300 mb-6">Please log in to access analytics dashboard</p>
          <a href="/login" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all duration-300 shadow-lg">
            Go to Login
          </a>
        </motion.div>
      </div>
    );
  }

  const MetricCard = ({ title, value, subtitle, icon, trend, color = "blue" }) => (
    <motion.div 
      whileHover={{ scale: 1.02, y: -2 }}
      className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/50 shadow-lg hover:shadow-xl transition-all duration-300"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-3">
            <div className={`w-12 h-12 bg-gradient-to-br from-${color}-500 to-${color}-600 rounded-xl flex items-center justify-center shadow-lg`}>
              <span className="text-white text-xl">{icon}</span>
            </div>
            <div>
              <h3 className="text-gray-600 text-sm font-semibold uppercase tracking-wide">{title}</h3>
              <p className="text-gray-900 text-2xl font-bold">{value}</p>
            </div>
          </div>
          {subtitle && <p className="text-gray-500 text-sm">{subtitle}</p>}
        </div>
        {trend && (
          <div className={`flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold ${
            trend > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            <span>{trend > 0 ? '↗' : '↘'}</span>
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
    </motion.div>
  );

  const ChartCard = ({ title, children, className = "" }) => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white/95 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/50 shadow-lg ${className}`}
    >
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
        {title}
      </h3>
      {children}
    </motion.div>
  );

  const ProgressBar = ({ value, max, color = "blue", label }) => (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-gray-600 font-medium">{label}</span>
        <span className="text-gray-900 font-bold">{value}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${(value / max) * 100}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={`h-full bg-gradient-to-r from-${color}-500 to-${color}-600 rounded-full shadow-sm`}
        />
      </div>
    </div>
  );

  const TimeRangeSelector = () => (
    <div className="flex bg-gray-100 rounded-xl p-1">
      {[
        { key: '7d', label: '7 Days' },
        { key: '30d', label: '30 Days' },
        { key: '90d', label: '90 Days' },
        { key: '1y', label: '1 Year' }
      ].map(range => (
        <button
          key={range.key}
          onClick={() => setSelectedTimeRange(range.key)}
          className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
            selectedTimeRange === range.key
              ? 'bg-white text-blue-600 shadow-md'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {range.label}
        </button>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-300 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-300 rounded-2xl"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-64 bg-gray-300 rounded-2xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-4"
        >
          <div className="flex items-center justify-center space-x-3">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-xl">
              <span className="text-white text-2xl">📊</span>
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-800 via-blue-800 to-purple-800 bg-clip-text text-transparent">
                Analytics Dashboard
              </h1>
              <p className="text-gray-600 text-lg">Advanced insights and performance metrics</p>
            </div>
          </div>
          
          <div className="flex justify-center">
            <TimeRangeSelector />
          </div>
        </motion.div>

        {/* Key Metrics */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <MetricCard
            title="Total Tasks"
            value={analyticsData?.overview.totalTasks}
            subtitle={`${analyticsData?.overview.completedTasks} completed`}
            icon="📋"
            trend={analyticsData?.overview.weeklyGrowth}
            color="blue"
          />
          <MetricCard
            title="Team Efficiency"
            value={`${analyticsData?.overview.efficiency}%`}
            subtitle="Above industry average"
            icon="⚡"
            trend={analyticsData?.overview.monthlyGrowth}
            color="green"
          />
          <MetricCard
            title="Total Expenses"
            value={`$${analyticsData?.overview.totalExpenses.toLocaleString()}`}
            subtitle="This month"
            icon="💰"
            trend={-2.3}
            color="purple"
          />
          <MetricCard
            title="Active Members"
            value={analyticsData?.overview.activeMembers}
            subtitle={`${analyticsData?.overview.satisfaction}/5.0 satisfaction`}
            icon="👥"
            trend={15.7}
            color="orange"
          />
        </motion.div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Task Performance */}
          <ChartCard title="🎯 Task Performance Analytics">
            <div className="space-y-6">
              <ProgressBar 
                value={analyticsData?.taskMetrics.completionRate} 
                max={100} 
                color="blue"
                label="Completion Rate"
              />
              <ProgressBar 
                value={85} 
                max={100} 
                color="green"
                label="On-Time Delivery"
              />
              <ProgressBar 
                value={92} 
                max={100} 
                color="purple"
                label="Quality Score"
              />
              
              <div className="grid grid-cols-3 gap-4 mt-6">
                <div className="text-center p-4 bg-red-50 rounded-xl">
                  <div className="text-2xl font-bold text-red-600">{analyticsData?.taskMetrics.tasksByPriority.high}</div>
                  <div className="text-sm text-red-500 font-medium">High Priority</div>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-xl">
                  <div className="text-2xl font-bold text-yellow-600">{analyticsData?.taskMetrics.tasksByPriority.medium}</div>
                  <div className="text-sm text-yellow-500 font-medium">Medium Priority</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-xl">
                  <div className="text-2xl font-bold text-green-600">{analyticsData?.taskMetrics.tasksByPriority.low}</div>
                  <div className="text-sm text-green-500 font-medium">Low Priority</div>
                </div>
              </div>
            </div>
          </ChartCard>

          {/* Expense Breakdown */}
          <ChartCard title="💳 Expense Distribution">
            <div className="space-y-4">
              {Object.entries(analyticsData?.expenseMetrics.categories || {}).map(([category, amount]) => {
                const percentage = (amount / analyticsData.expenseMetrics.totalThisMonth) * 100;
                const colors = {
                  groceries: 'green',
                  utilities: 'blue',
                  entertainment: 'purple',
                  transport: 'orange',
                  other: 'gray'
                };
                return (
                  <div key={category} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-700 font-medium capitalize">{category}</span>
                      <div className="text-right">
                        <span className="text-gray-900 font-bold">${amount.toFixed(2)}</span>
                        <span className="text-gray-500 text-sm ml-2">{percentage.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 bg-gradient-to-r from-${colors[category]}-400 to-${colors[category]}-600 rounded-full`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>

          {/* Team Performance */}
          <ChartCard title="🏆 Team Performance Leaderboard">
            <div className="space-y-4">
              {analyticsData?.teamMetrics.memberActivity.map((member, index) => (
                <motion.div 
                  key={member.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl border border-gray-200"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                      index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                      index === 1 ? 'bg-gradient-to-r from-gray-400 to-gray-600' :
                      index === 2 ? 'bg-gradient-to-r from-orange-400 to-orange-600' :
                      'bg-gradient-to-r from-blue-400 to-blue-600'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{member.name}</div>
                      <div className="text-sm text-gray-500">{member.tasks} tasks • {member.expenses} expenses</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-gray-900">{member.score}</div>
                    <div className="text-xs text-gray-500">Performance Score</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </ChartCard>

          {/* Trends & Predictions */}
          <ChartCard title="📈 AI-Powered Insights">
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 border border-blue-200">
                <div className="flex items-center space-x-3 mb-3">
                  <span className="text-2xl">🤖</span>
                  <h4 className="font-bold text-gray-900">AI Recommendations</h4>
                </div>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start space-x-2">
                    <span className="text-green-500 mt-1">✓</span>
                    <span>Consider redistributing high-priority tasks to balance workload</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-blue-500 mt-1">📊</span>
                    <span>Grocery expenses are 23% above average - review budget allocation</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-purple-500 mt-1">⚡</span>
                    <span>Team efficiency improved by 12% this month</span>
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-xl border border-green-200">
                  <div className="text-xl font-bold text-green-600">94.2%</div>
                  <div className="text-xs text-green-500 font-medium">Prediction Accuracy</div>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <div className="text-xl font-bold text-blue-600">+15%</div>
                  <div className="text-xs text-blue-500 font-medium">Projected Growth</div>
                </div>
              </div>
            </div>
          </ChartCard>
        </div>

        {/* Action Items */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/50 shadow-lg"
        >
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            🎯 Recommended Actions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <motion.div 
              whileHover={{ scale: 1.02 }}
              className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 cursor-pointer"
            >
              <div className="text-blue-600 text-xl mb-2">📋</div>
              <h4 className="font-semibold text-blue-900 mb-1">Optimize Task Distribution</h4>
              <p className="text-blue-700 text-sm">Balance workload across team members for better efficiency</p>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.02 }}
              className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200 cursor-pointer"
            >
              <div className="text-purple-600 text-xl mb-2">💰</div>
              <h4 className="font-semibold text-purple-900 mb-1">Review Budget Allocation</h4>
              <p className="text-purple-700 text-sm">Analyze spending patterns and adjust category budgets</p>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.02 }}
              className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200 cursor-pointer"
            >
              <div className="text-green-600 text-xl mb-2">🚀</div>
              <h4 className="font-semibold text-green-900 mb-1">Boost Team Engagement</h4>
              <p className="text-green-700 text-sm">Implement gamification features to increase participation</p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Analytics;
