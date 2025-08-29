import React, { useState, useEffect, useCallback } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

function BusinessIntelligence() {
  const [biData, setBiData] = useState(null);
  const [timeRange] = useState('quarter');
  const [activeView, setActiveView] = useState('overview');

  const fetchBusinessIntelligence = useCallback(async () => {
    try {
      const response = await fetch(`/api/business-intelligence/${timeRange}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setBiData(data.insights);
    } catch (error) {
      console.error('Error fetching BI data:', error);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchBusinessIntelligence();
  }, [fetchBusinessIntelligence]);


  if (!biData) return <div className="loading">Loading Business Intelligence...</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 mb-8">
          <h1 className="text-4xl font-bold text-white mb-4 flex items-center">
            📊 Business Intelligence Dashboard
          </h1>
          <div className="flex space-x-4">
            {['overview', 'predictive', 'comparative', 'optimization'].map(view => (
              <button
                key={view}
                onClick={() => setActiveView(view)}
                className={`px-6 py-3 rounded-xl transition-all ${
                  activeView === view
                    ? 'bg-white text-indigo-900 shadow-lg'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                {view.charAt(0).toUpperCase() + view.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Dashboard */}
        {activeView === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {/* KPI Cards */}
            <div className="xl:col-span-3">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl p-6 text-white">
                  <h3 className="text-sm font-medium opacity-90">Household Efficiency</h3>
                  <p className="text-3xl font-bold mt-2">{biData.efficiency.overall}%</p>
                  <p className="text-sm mt-1 opacity-75">↗ +12% from last month</p>
                </div>
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
                  <h3 className="text-sm font-medium opacity-90">Cost Savings</h3>
                  <p className="text-3xl font-bold mt-2">${biData.savings.total}</p>
                  <p className="text-sm mt-1 opacity-75">AI-optimized savings</p>
                </div>
                <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
                  <h3 className="text-sm font-medium opacity-90">Task Completion</h3>
                  <p className="text-3xl font-bold mt-2">{biData.tasks.completionRate}%</p>
                  <p className="text-sm mt-1 opacity-75">↗ +8% this week</p>
                </div>
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-6 text-white">
                  <h3 className="text-sm font-medium opacity-90">ROI Score</h3>
                  <p className="text-3xl font-bold mt-2">{biData.roi.score}</p>
                  <p className="text-sm mt-1 opacity-75">AI-calculated ROI</p>
                </div>
              </div>
            </div>

            {/* Advanced Charts */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">🔮 Predictive Analytics</h3>
              <Line
                data={biData.charts.predictive}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { labels: { color: 'white' } },
                  },
                  scales: {
                    x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                    y: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } }
                  }
                }}
              />
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">📈 Performance Trends</h3>
              <Bar
                data={biData.charts.performance}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { labels: { color: 'white' } },
                  },
                  scales: {
                    x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                    y: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } }
                  }
                }}
              />
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">🎯 Goal Achievement</h3>
              <Doughnut
                data={biData.charts.goals}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { labels: { color: 'white' } }
                  }
                }}
              />
            </div>

            {/* AI Insights */}
            <div className="xl:col-span-2 bg-gradient-to-r from-cyan-900/50 to-blue-900/50 backdrop-blur-md rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">🤖 AI Strategic Insights</h3>
              <div className="space-y-4">
                {biData.aiInsights.map((insight, index) => (
                  <div key={index} className="bg-white/10 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-white">{insight.title}</h4>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        insight.impact === 'high' ? 'bg-red-500 text-white' :
                        insight.impact === 'medium' ? 'bg-yellow-500 text-black' :
                        'bg-green-500 text-white'
                      }`}>
                        {insight.impact.toUpperCase()} IMPACT
                      </span>
                    </div>
                    <p className="text-gray-200 text-sm">{insight.description}</p>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-gray-300">Confidence: {insight.confidence}%</span>
                      <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded text-xs">
                        Apply Suggestion
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Optimization Opportunities */}
            <div className="bg-gradient-to-r from-emerald-900/50 to-green-900/50 backdrop-blur-md rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">⚡ Optimization Opportunities</h3>
              <div className="space-y-3">
                {biData.optimizations.map((opt, index) => (
                  <div key={index} className="flex items-center justify-between bg-white/10 rounded-lg p-3">
                    <div>
                      <p className="text-white font-medium">{opt.area}</p>
                      <p className="text-sm text-gray-300">Potential savings: ${opt.savings}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-emerald-400 font-bold">{opt.improvement}%</p>
                      <p className="text-xs text-gray-400">improvement</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Predictive Analytics */}
        {activeView === 'predictive' && (
          <div className="space-y-8">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
              <h2 className="text-2xl font-bold text-white mb-6">🔮 Predictive Analytics</h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Future Expense Predictions</h3>
                  <Line
                    data={biData.predictions.expenses}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: { labels: { color: 'white' } }
                      },
                      scales: {
                        x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                        y: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } }
                      }
                    }}
                  />
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Task Completion Forecasts</h3>
                  <Line
                    data={biData.predictions.tasks}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: { labels: { color: 'white' } }
                      },
                      scales: {
                        x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                        y: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } }
                      }
                    }}
                  />
                </div>
              </div>

              {/* Scenario Planning */}
              <div className="mt-8">
                <h3 className="text-lg font-semibold text-white mb-4">📊 Scenario Planning</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {biData.scenarios.map((scenario, index) => (
                    <div key={index} className="bg-white/10 rounded-lg p-4">
                      <h4 className="font-semibold text-white mb-2">{scenario.name}</h4>
                      <p className="text-gray-300 text-sm mb-3">{scenario.description}</p>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Impact:</span>
                          <span className="text-white font-medium">{scenario.impact}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Probability:</span>
                          <span className="text-white font-medium">{scenario.probability}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BusinessIntelligence;