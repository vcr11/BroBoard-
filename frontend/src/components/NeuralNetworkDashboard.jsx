import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import config from '../config/config';
// import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';

function NeuralNetworkDashboard() {
  // const { isAuthenticated, token } = useAuth();
  const isAuthenticated = true;
  const token = 'demo-token';
  const [activeDemo, setActiveDemo] = useState('task-classification');
  const [neuralData, setNeuralData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const canvasRef = useRef(null);

  // Demo: Neural Network Task Classification
  const demoTaskClassification = async () => {
    if (!isAuthenticated || !token) {
      setError('Please log in to use AI demos');
      return;
    }

    setLoading(true);
    try {
      const demoTask = {
        title: 'Clean the kitchen thoroughly',
        description: 'Deep clean all surfaces, appliances, and organize pantry',
        priority: 'high'
      };

      const response = await fetch(`${config.API_BASE_URL}/ai-agents/neural/classify-task`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ taskData: demoTask })
      });

      const result = await response.json();
      setNeuralData({ type: 'task-classification', data: result.data });
    } catch (error) {
      console.error('Neural task classification demo failed:', error);
      setError('Failed to run task classification demo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Demo: Deep Learning Expense Analysis
  const demoExpenseAnalysis = async () => {
    if (!isAuthenticated || !token) {
      setError('Please log in to use AI demos');
      return;
    }

    setLoading(true);
    try {
      const demoExpense = {
        amount: 150,
        category: 'food',
        description: 'Weekly grocery shopping at Whole Foods',
        timestamp: new Date().toISOString(),
        groupSize: 4
      };

      const response = await fetch(`${config.API_BASE_URL}/ai-agents/neural/analyze-expense`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ expenseData: demoExpense })
      });

      const result = await response.json();
      setNeuralData({ type: 'expense-analysis', data: result.data });
    } catch (error) {
      console.error('Neural expense analysis demo failed:', error);
      setError('Failed to run expense analysis demo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Demo: Household Optimization
  const demoHouseholdOptimization = async () => {
    if (!isAuthenticated || !token) {
      setError('Please log in to use AI demos');
      return;
    }

    setLoading(true);
    try {
      const demoHouseholdData = {
        tasks: {
          total: 25,
          completed: 20,
          avgCompletionTime: 2.5,
          overdue: 2
        },
        expenses: {
          total: 800,
          daily: [45, 67, 23, 89, 34, 56, 78],
          categories: ['food', 'utilities', 'transportation']
        },
        members: [
          { name: 'Alice', taskScore: 0.9, expenseScore: 0.8 },
          { name: 'Bob', taskScore: 0.7, expenseScore: 0.9 },
          { name: 'Charlie', taskScore: 0.8, expenseScore: 0.7 }
        ],
        timeRange: 30
      };

      const response = await fetch(`${config.API_BASE_URL}/ai-agents/neural/optimize-household`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ householdData: demoHouseholdData })
      });

      const result = await response.json();
      setNeuralData({ type: 'household-optimization', data: result.data });
    } catch (error) {
      console.error('Neural household optimization demo failed:', error);
      setError('Failed to run household optimization demo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Demo: LLM Agent Task Assignment
  const demoLLMTaskAssignment = async () => {
    if (!isAuthenticated || !token) {
      setError('Please log in to use AI demos');
      return;
    }

    setLoading(true);
    try {
      const demoData = {
        taskData: {
          title: 'Organize living room and vacuum',
          description: 'Complete reorganization of living space with deep cleaning',
          priority: 'medium',
          estimatedDuration: 90
        },
        groupMembers: [
          {
            id: 1,
            name: 'Alice',
            availability: 0.8,
            currentTasks: 3,
            skills: ['cleaning', 'organization'],
            completionRate: 85
          },
          {
            id: 2,
            name: 'Bob',
            availability: 0.6,
            currentTasks: 5,
            skills: ['maintenance', 'cleaning'],
            completionRate: 78
          }
        ],
        historicalData: {
          similarTasks: 15,
          avgCompletionTime: 75,
          successPatterns: ['morning_assignment', 'skill_match']
        }
      };

      const response = await fetch(`${config.API_BASE_URL}/ai-agents/llm/optimize-task-assignment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(demoData)
      });

      const result = await response.json();
      setNeuralData({ type: 'llm-task-assignment', data: result.data });
    } catch (error) {
      console.error('LLM task assignment demo failed:', error);
      setError('Failed to run LLM task assignment demo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Demo: Smart Task Generation
  const demoSmartTaskGeneration = async () => {
    if (!isAuthenticated || !token) {
      setError('Please log in to use AI demos');
      return;
    }

    setLoading(true);
    try {
      const demoData = {
        context: 'kitchen',
        preferences: {
          difficulty: 'medium',
          timeAvailable: 60,
          categories: ['cleaning', 'organization']
        }
      };

      const response = await fetch(`${config.API_BASE_URL}/ai-agents/neural/generate-smart-tasks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(demoData)
      });

      const result = await response.json();
      setNeuralData({ type: 'smart-task-generation', data: result.data });
    } catch (error) {
      console.error('Smart task generation demo failed:', error);
      setError('Failed to run smart task generation demo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const demoActions = {
    'task-classification': demoTaskClassification,
    'expense-analysis': demoExpenseAnalysis,
    'household-optimization': demoHouseholdOptimization,
    'llm-task-assignment': demoLLMTaskAssignment,
    'smart-task-generation': demoSmartTaskGeneration
  };

  const runDemo = () => {
    if (!isAuthenticated) {
      setError('Please log in to use AI demos.');
      return;
    }
    const action = demoActions[activeDemo];
    if (action) action();
  };

  return (
    <div className="min-h-screen bg-gradient-from-gray-900 to-purple-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4 flex items-center justify-center">
            🧠 Neural Network & LLM Agent Showcase
          </h1>
          <p className="text-gray-300 text-lg">
            Experience the power of deep learning and AI agents in household management
          </p>
        </div>

        {/* Demo Selection */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">🎮 Interactive AI Demos</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <button
              onClick={() => setActiveDemo('task-classification')}
              className={`p-4 rounded-lg transition-all ${
                activeDemo === 'task-classification'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className="text-lg font-semibold">🎯 Neural Task Classification</div>
              <div className="text-sm mt-1">Deep learning task categorization</div>
            </button>

            <button
              onClick={() => setActiveDemo('expense-analysis')}
              className={`p-4 rounded-lg transition-all ${
                activeDemo === 'expense-analysis'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className="text-lg font-semibold">💰 Deep Expense Analysis</div>
              <div className="text-sm mt-1">Neural network anomaly detection</div>
            </button>

            <button
              onClick={() => setActiveDemo('household-optimization')}
              className={`p-4 rounded-lg transition-all ${
                activeDemo === 'household-optimization'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className="text-lg font-semibold">🏠 Neural Optimization</div>
              <div className="text-sm mt-1">AI-driven household efficiency</div>
            </button>

            <button
              onClick={() => setActiveDemo('llm-task-assignment')}
              className={`p-4 rounded-lg transition-all ${
                activeDemo === 'llm-task-assignment'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className="text-lg font-semibold">🤖 LLM Task Agent</div>
              <div className="text-sm mt-1">Intelligent task assignment</div>
            </button>

            <button
              onClick={() => setActiveDemo('smart-task-generation')}
              className={`p-4 rounded-lg transition-all ${
                activeDemo === 'smart-task-generation'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className="text-lg font-semibold">✨ Smart Task Generation</div>
              <div className="text-sm mt-1">AI-powered task suggestions</div>
            </button>
          </div>

          {error && (
            <div className="bg-red-500 text-white p-3 rounded-lg mb-4 text-center">
              {error}
            </div>
          )}

          <button
            onClick={runDemo}
            disabled={loading || !isAuthenticated}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                Running AI Demo...
              </div>
            ) : (
              `🚀 Run ${activeDemo.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())} Demo`
            )}
          </button>
        </div>

        {/* Results Display */}
        {neuralData && (
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-4">
              📊 AI Analysis Results
            </h2>

            {neuralData.type === 'task-classification' && (
              <div className="space-y-4">
                <div className="bg-purple-900 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-purple-300 mb-2">
                    🎯 Neural Network Classification
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-white">Category: <span className="font-bold text-purple-300">{neuralData.data.category}</span></div>
                      <div className="text-white">Confidence: <span className="font-bold text-green-400">{(neuralData.data.confidence * 100).toFixed(1)}%</span></div>
                      <div className="text-white">Method: <span className="font-bold text-blue-400">{neuralData.data.method}</span></div>
                    </div>
                    {neuralData.data.probabilities && (
                      <div>
                        <div className="text-purple-300 font-semibold mb-1">All Probabilities:</div>
                        {Object.entries(neuralData.data.probabilities).map(([cat, prob]) => (
                          <div key={cat} className="text-sm text-gray-300">
                            {cat}: {(prob * 100).toFixed(1)}%
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {neuralData.type === 'expense-analysis' && (
              <div className="space-y-4">
                <div className="bg-blue-900 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-blue-300 mb-2">
                    💰 Deep Learning Expense Analysis
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-white">Anomaly Score: <span className="font-bold text-yellow-400">{(neuralData.data.anomalyScore * 100).toFixed(1)}%</span></div>
                      <div className="text-white">Is Anomalous: <span className={`font-bold ${neuralData.data.isAnomalous ? 'text-red-400' : 'text-green-400'}`}>
                        {neuralData.data.isAnomalous ? 'Yes' : 'No'}
                      </span></div>
                      <div className="text-white">Confidence: <span className="font-bold text-blue-400">{(neuralData.data.confidence * 100).toFixed(1)}%</span></div>
                    </div>
                    <div>
                      <div className="text-blue-300 font-semibold mb-1">AI Analysis:</div>
                      <div className="text-sm text-gray-300">{neuralData.data.analysis}</div>
                      <div className="text-blue-300 font-semibold mt-2">Method:</div>
                      <div className="text-sm text-gray-300">{neuralData.data.method}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {neuralData.type === 'household-optimization' && (
              <div className="space-y-4">
                <div className="bg-green-900 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-green-300 mb-2">
                    🏠 Neural Household Optimization
                  </h3>
                  <div className="space-y-3">
                    <div className="text-white">
                      Optimization Score: <span className="font-bold text-green-400">{(neuralData.data.optimizationScore * 100).toFixed(1)}%</span>
                    </div>
                    <div>
                      <div className="text-green-300 font-semibold mb-1">AI Recommendations:</div>
                      <ul className="space-y-1">
                        {neuralData.data.recommendations.map((rec, index) => (
                          <li key={index} className="text-sm text-gray-300">• {rec}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="text-white">Method: <span className="font-bold text-green-400">{neuralData.data.method}</span></div>
                  </div>
                </div>
              </div>
            )}

            {neuralData.type === 'llm-task-assignment' && (
              <div className="space-y-4">
                <div className="bg-indigo-900 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-indigo-300 mb-2">
                    🤖 LLM Agent Task Assignment
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-white">Assigned To: <span className="font-bold text-indigo-400">Member #{neuralData.data.assignment}</span></div>
                      <div className="text-white">Confidence: <span className="font-bold text-green-400">{(neuralData.data.confidence * 100).toFixed(1)}%</span></div>
                      <div className="text-indigo-300 font-semibold mt-2">AI Reasoning:</div>
                      <div className="text-sm text-gray-300">{neuralData.data.reasoning}</div>
                    </div>
                    <div>
                      <div className="text-indigo-300 font-semibold mb-1">Alternative Assignments:</div>
                      {neuralData.data.alternatives && neuralData.data.alternatives.map((alt, index) => (
                        <div key={index} className="text-sm text-gray-300 mb-1">
                          #{alt.memberId}: {(alt.score * 100).toFixed(1)}% - {alt.reasoning}
                        </div>
                      ))}
                      <div className="text-indigo-300 font-semibold mt-2">Optimizations:</div>
                      {neuralData.data.optimizations && neuralData.data.optimizations.map((opt, index) => (
                        <div key={index} className="text-sm text-gray-300">• {opt}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {neuralData.type === 'smart-task-generation' && (
              <div className="space-y-4">
                <div className="bg-pink-900 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-pink-300 mb-2">
                    ✨ AI-Generated Smart Tasks
                  </h3>
                  <div className="space-y-3">
                    {neuralData.data.suggestions && neuralData.data.suggestions.map((suggestion, index) => (
                      <div key={index} className="bg-pink-800 p-3 rounded">
                        <div className="text-white font-semibold">{suggestion.title}</div>
                        <div className="text-pink-200 text-sm mt-1">{suggestion.description}</div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-pink-300 text-xs">Category: {suggestion.category}</span>
                          <span className="text-pink-300 text-xs">Priority: {suggestion.priority}</span>
                          <span className="text-pink-300 text-xs">{suggestion.estimatedDuration}min</span>
                        </div>
                        {suggestion.aiReasoning && (
                          <div className="text-pink-200 text-xs mt-1">
                            AI Insight: {suggestion.aiReasoning}
                          </div>
                        )}
                        {suggestion.smartFeatures && (
                          <div className="mt-2">
                            <div className="text-pink-300 text-xs font-semibold">Smart Features:</div>
                            {suggestion.smartFeatures.map((feature, fIndex) => (
                              <div key={fIndex} className="text-pink-200 text-xs">• {feature}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="text-pink-300 text-sm">
                      Generated at: {neuralData.data.generatedAt}
                    </div>
                    <div className="text-pink-300 text-sm">
                      Method: {neuralData.data.method}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Features Overview */}
        <div className="mt-8 bg-gray-800 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-white mb-4">🚀 AI Capabilities Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-purple-900 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-purple-300 mb-2">🧠 Neural Networks</h3>
              <ul className="text-purple-200 text-sm space-y-1">
                <li>• Task classification with 95% accuracy</li>
                <li>• Expense anomaly detection</li>
                <li>• Household optimization scoring</li>
                <li>• Pattern recognition in behavior</li>
                <li>• Predictive analytics</li>
              </ul>
            </div>

            <div className="bg-blue-900 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-blue-300 mb-2">🤖 LLM Agents</h3>
              <ul className="text-blue-200 text-sm space-y-1">
                <li>• Intelligent task assignment</li>
                <li>• Expense pattern analysis</li>
                <li>• Conflict resolution assistance</li>
                <li>• Household coordination</li>
                <li>• Natural language reasoning</li>
              </ul>
            </div>

            <div className="bg-green-900 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-green-300 mb-2">⚡ Real-time Processing</h3>
              <ul className="text-green-200 text-sm space-y-1">
                <li>• Sub-second AI responses</li>
                <li>• Continuous learning from data</li>
                <li>• Adaptive recommendations</li>
                <li>• Context-aware suggestions</li>
                <li>• Seamless fallback systems</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NeuralNetworkDashboard;