
import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api/api';
import config from '../config/config';

function Expenses() {
  // State management
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showEditExpense, setShowEditExpense] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: 'household',
    splitWith: [],
    splitType: 'equal',
    customSplits: {},
    notes: '',
    receipt: null
  });
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [showAiAnalysis, setShowAiAnalysis] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token') || localStorage.getItem('authToken');
      
      const [expensesRes, balancesRes, membersRes] = await Promise.all([
        expenseAPI.getGroupExpenses(),
        expenseAPI.getGroupBalances(),
        fetch('/api/group/users', {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }).then(res => {
          if (!res.ok) throw new Error('Failed to fetch group members');
          return res.json();
        })
      ]);

      const expenses = expensesRes?.expenses || expensesRes?.data?.expenses || [];
      const balances = balancesRes?.balances || balancesRes?.data?.balances || {};
      const members = membersRes?.users || membersRes?.data?.users || [];

      setExpenses(expenses);
      setBalances(balances);
      setGroupMembers(members);
    } catch (error) {
      console.error('Error fetching data:', error);
      const errorMessage = error.message || 'Failed to fetch data. Please try again later.';
      setError(errorMessage);
      window.showToast?.(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.description.trim() || !newExpense.amount || parseFloat(newExpense.amount) <= 0) {
      setError('Description and a valid amount are required.');
      window.showToast?.('Description and a valid amount are required.', 'error');
      return;
    }

    try {
      const expenseData = {
        description: newExpense.description.trim(),
        amount: parseFloat(newExpense.amount),
        category: newExpense.category,
        splitType: newExpense.splitType,
        splitWith: newExpense.splitWith,
        customSplits: newExpense.customSplits,
        notes: newExpense.notes
      };

      await expenseAPI.updateExpense(editingExpense.id, expenseData);
      setShowEditExpense(false);
      setEditingExpense(null);
      setNewExpense({
        description: '',
        amount: '',
        category: 'household',
        splitWith: [],
        splitType: 'equal',
        customSplits: {},
        notes: '',
        receipt: null
      });
      fetchData();
      window.showToast?.('Expense updated successfully!', 'success');
    } catch (error) {
      console.error('Error updating expense:', error);
      if (error.response && error.response.data && error.response.data.error) {
        setError(error.response.data.error);
        window.showToast?.(error.response.data.error, 'error');
      } else {
        setError('Failed to update expense');
        window.showToast?.('Failed to update expense', 'error');
      }
    }
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense);
    setNewExpense({
      description: expense.description,
      amount: expense.amount.toString(),
      category: expense.category,
      splitWith: expense.split_with || [],
      splitType: expense.split_type || 'equal',
      customSplits: expense.custom_splits || {},
      notes: expense.notes || '',
      receipt: null
    });
    setShowEditExpense(true);
  };

  const handleDeleteExpense = async (expenseId) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      try {
        await expenseAPI.deleteExpense(expenseId);
        fetchData();
        window.showToast?.('Expense deleted successfully!', 'success');
      } catch (error) {
        console.error('Error deleting expense:', error);
        window.showToast?.('Failed to delete expense', 'error');
      }
    }
  };

  const toggleMemberInSplit = (memberId) => {
    setNewExpense(prev => ({
      ...prev,
      splitWith: prev.splitWith.includes(memberId)
        ? prev.splitWith.filter(id => id !== memberId)
        : [...prev.splitWith, memberId]
    }));
  };

  const updateCustomSplit = (memberId, value) => {
    setNewExpense(prev => ({
      ...prev,
      customSplits: {
        ...prev.customSplits,
        [memberId]: parseFloat(value) || 0
      }
    }));
  };

  const calculateEqualSplit = () => {
    const participants = [JSON.parse(localStorage.getItem('user') || '{}').id, ...newExpense.splitWith];
    const uniqueParticipants = [...new Set(participants)];

    if (newExpense.amount) {
      const totalAmount = parseFloat(newExpense.amount);
      const numParticipants = uniqueParticipants.length;

      if (numParticipants === 0) return '0.00';

      const splitAmount = totalAmount / numParticipants;
      return splitAmount.toFixed(2);
    }
    return '0.00';
  };

  const getTotalCustomAmount = () => {
    return Object.values(newExpense.customSplits).reduce((sum, amount) => sum + (parseFloat(amount) || 0), 0);
  };

  const getTotalPercentage = () => {
    return Object.values(newExpense.customSplits).reduce((sum, percentage) => sum + (parseFloat(percentage) || 0), 0);
  };

  const calculateTotalOwed = () => {
    if (!balances || Object.keys(balances).length === 0) return 0;
    return Object.values(balances)
      .filter(balance => balance.netBalance < 0)
      .reduce((sum, balance) => sum + Math.abs(balance.netBalance || 0), 0);
  };

  const calculateTotalOwedToYou = () => {
    if (!balances || Object.keys(balances).length === 0) return 0;
    return Object.values(balances)
      .filter(balance => balance.netBalance > 0)
      .reduce((sum, balance) => sum + (balance.netBalance || 0), 0);
  };

  const calculateTotalSpent = () => {
    return expenses.reduce((sum, expense) => sum + (parseFloat(expense.amount) || 0), 0);
  };

  const handleAIAnalysis = async () => {
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/expense/analysis/month`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAiAnalysis(data.data);
        setShowAiAnalysis(true);
      } else {
        const errorText = await response.text();
        console.error('Failed to fetch AI analysis:', response.status, errorText);
        setError('Failed to generate AI analysis. Please try again later.');
        window.showToast?.('Failed to generate AI analysis. Please try again later.', 'error');
      }
    } catch (error) {
      console.error('Error fetching AI analysis:', error);
      setError('Failed to generate AI analysis');
      window.showToast?.('Failed to generate AI analysis', 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!newExpense.description.trim() || !newExpense.amount || parseFloat(newExpense.amount) <= 0) {
      setError('Description and a valid amount are required.');
      window.showToast?.('Description and a valid amount are required.', 'error');
      return;
    }

    if (newExpense.splitType === 'percentage' && getTotalPercentage() !== 100) {
      setError('Percentage splits must total 100%');
      window.showToast?.('Percentage splits must total 100%', 'error');
      return;
    }

    if (newExpense.splitType === 'exact' && Math.abs(getTotalCustomAmount() - parseFloat(newExpense.amount)) >= 0.01) {
      setError('Exact split amounts must equal the total expense amount');
      window.showToast?.('Exact split amounts must equal the total expense amount', 'error');
      return;
    }

    try {
      setError('');

      let finalCategory = newExpense.category;
      if (newExpense.description && newExpense.description.length > 3) {
        try {
          const categorizationResponse = await expenseAPI.categorizeExpense({
            description: newExpense.description,
            amount: parseFloat(newExpense.amount)
          });

          if (categorizationResponse.data && categorizationResponse.data.confidence > 60) {
            finalCategory = categorizationResponse.data.suggestedCategory;
            setSuccessMessage(`AI suggested category: ${categorizationResponse.data.suggestedCategory} (${Math.round(categorizationResponse.data.confidence)}% confidence)`);
          }
        } catch (aiError) {
          console.log('AI categorization failed, using manual category');
        }
      }

      const expenseData = {
        description: newExpense.description.trim(),
        amount: parseFloat(newExpense.amount),
        category: finalCategory,
        splitWith: newExpense.splitWith,
        splitType: newExpense.splitType,
        customSplits: newExpense.customSplits,
        notes: newExpense.notes
      };

      await expenseAPI.createExpense(expenseData);

      setShowAddExpense(false);
      setNewExpense({
        description: '',
        amount: '',
        category: 'household',
        splitWith: [],
        splitType: 'equal',
        customSplits: {},
        notes: '',
        receipt: null
      });

      fetchData();

      if (!successMessage) {
        window.showToast?.('Expense added successfully!', 'success');
      }

      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      console.error('Error adding expense:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to add expense. Please try again.';
      setError(errorMessage);
      window.showToast?.(errorMessage, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section - Matches BroBoard Design */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">💰</span>
                </div>
                <h1 className="text-2xl font-bold text-gray-900">Group Expenses</h1>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Track and split expenses with your roommates efficiently
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleAIAnalysis}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-purple-700 bg-purple-100 border border-purple-200 rounded-lg hover:bg-purple-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors"
              >
                <span className="mr-2">🤖</span>
                AI Analysis
              </button>
              <button
                onClick={() => setShowAddExpense(true)}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                <span className="mr-2">+</span>
                Add Expense
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">You Are Owed</p>
                <p className="text-2xl font-bold text-green-600">${calculateTotalOwedToYou().toFixed(2)}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <span className="text-green-600 text-xl">↗️</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">You Owe</p>
                <p className={`text-2xl font-bold ${calculateTotalOwed() > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  ${Math.abs(calculateTotalOwed()).toFixed(2)}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                calculateTotalOwed() > 0 ? 'bg-red-100' : 'bg-gray-100'
              }`}>
                <span className={`text-xl ${calculateTotalOwed() > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  {calculateTotalOwed() > 0 ? '↙️' : '✅'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Group Spent</p>
                <p className="text-2xl font-bold text-blue-600">${calculateTotalSpent().toFixed(2)}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-blue-600 text-xl">💳</span>
              </div>
            </div>
          </div>
        </div>

        {/* Group Balances */}
        {Object.keys(balances).length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Group Balances</h2>
            <div className="space-y-4">
              {Object.entries(balances).map(([userId, balance]) => (
                <div key={userId} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                      <span className="text-gray-600 font-medium">
                        {balance.name?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{balance.name}</p>
                      <p className="text-sm text-gray-500">
                        Paid: ${balance.totalPaid.toFixed(2)} • Share: ${balance.totalOwes.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    balance.netBalance > 0
                      ? 'bg-green-100 text-green-800'
                      : balance.netBalance < 0
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {balance.netBalance > 0
                      ? `+$${balance.netBalance.toFixed(2)}`
                      : balance.netBalance < 0
                      ? `-$${Math.abs(balance.netBalance).toFixed(2)}`
                      : 'Even'
                    }
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Expenses */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Recent Expenses</h2>
          </div>
          
          <div className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">Loading expenses...</p>
              </div>
            ) : expenses.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">💳</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No expenses yet</h3>
                <p className="text-gray-500">Start by adding your first group expense</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {expenses.map((expense) => {
                  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
                  const canEdit = expense.paid_by === currentUser.id;

                  return (
                    <div key={expense.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg truncate">{expense.description}</h3>
                          <p className="text-sm text-gray-500 mt-1">
                            Paid by {expense.paid_by_name}
                          </p>
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-xl font-bold text-green-600">${parseFloat(expense.amount).toFixed(2)}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                          {expense.category}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(expense.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="text-xs text-gray-500 mb-3">
                        {expense.split_type === 'equal'
                          ? `Split equally ${expense.split_with?.length + 1 || 1} ways`
                          : expense.split_type === 'percentage'
                          ? 'Split by percentage'
                          : expense.split_type === 'exact'
                          ? 'Split by exact amounts'
                          : 'Split by shares'
                        }
                      </div>

                      {expense.notes && (
                        <p className="text-xs text-gray-500 mb-3 italic">{expense.notes}</p>
                      )}

                      {canEdit && (
                        <div className="flex gap-2 pt-3 border-t border-gray-100">
                          <button
                            onClick={() => handleEditExpense(expense)}
                            className="flex-1 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(expense.id)}
                            className="flex-1 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Analysis Modal */}
      {showAiAnalysis && aiAnalysis && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 flex items-center">
                🤖 AI Spending Analysis
              </h3>
              <button
                onClick={() => setShowAiAnalysis(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {aiAnalysis.insights && aiAnalysis.insights.length > 0 && (
                <div>
                  <h4 className="font-semibold text-green-600 mb-3">💡 Key Insights</h4>
                  {aiAnalysis.insights.map((insight, index) => (
                    <div key={index} className={`p-4 rounded-lg mb-3 ${
                      insight.severity === 'warning' ? 'bg-yellow-50 border border-yellow-200 text-yellow-800' : 'bg-blue-50 border border-blue-200 text-blue-800'
                    }`}>
                      {insight.message}
                    </div>
                  ))}
                </div>
              )}

              {aiAnalysis.recommendations && aiAnalysis.recommendations.length > 0 && (
                <div>
                  <h4 className="font-semibold text-purple-600 mb-3">🎯 AI Recommendations</h4>
                  {aiAnalysis.recommendations.map((rec, index) => (
                    <div key={index} className="p-4 bg-purple-50 border border-purple-200 text-purple-800 rounded-lg mb-3">
                      <div className="font-medium">{rec.message}</div>
                      {rec.currentAmount && (
                        <div className="text-sm mt-2">
                          Current: ${rec.currentAmount.toFixed(2)} → Suggested: ${rec.suggestedAmount.toFixed(2)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {aiAnalysis.patterns && (
                <div>
                  <h4 className="font-semibold text-cyan-600 mb-3">📊 Spending Patterns</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {aiAnalysis.patterns.byCategory && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h5 className="font-medium text-gray-900 mb-3">By Category</h5>
                        {Object.entries(aiAnalysis.patterns.byCategory).map(([category, amount]) => (
                          <div key={category} className="flex justify-between text-sm mb-2">
                            <span className="capitalize text-gray-600">{category}</span>
                            <span className="font-medium">${amount.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {aiAnalysis.anomalies && aiAnalysis.anomalies.length > 0 && (
                <div>
                  <h4 className="font-semibold text-red-600 mb-3">⚠️ Detected Anomalies</h4>
                  {aiAnalysis.anomalies.map((anomaly, index) => (
                    <div key={index} className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg mb-3">
                      {anomaly.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showAddExpense && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 max-h-screen overflow-y-auto shadow-xl">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Add New Expense</h2>
            {error && <div className="text-red-600 text-sm mb-4 p-3 bg-red-50 rounded-lg">{error}</div>}
            {successMessage && !error && <div className="text-green-600 text-sm mb-4 p-3 bg-green-50 rounded-lg">{successMessage}</div>}
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <input
                  type="text"
                  value={newExpense.description}
                  onChange={(e) => { 
                    setNewExpense(prev => ({...prev, description: e.target.value})); 
                    setError(''); 
                    setSuccessMessage(''); 
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter expense description"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={newExpense.amount}
                  onChange={(e) => { 
                    setNewExpense(prev => ({...prev, amount: e.target.value})); 
                    setError(''); 
                    setSuccessMessage(''); 
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense(prev => ({...prev, category: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="rent">🏡 Rent & Housing</option>
                  <option value="utilities">⚡ Utilities (Electric, Gas, Water)</option>
                  <option value="internet">📡 Internet & Phone</option>
                  <option value="groceries">🛒 Groceries</option>
                  <option value="household">🧽 Household Supplies</option>
                  <option value="food">🍕 Food & Dining</option>
                  <option value="transportation">🚗 Transportation</option>
                  <option value="parking">🅿️ Parking & Tolls</option>
                  <option value="entertainment">🎬 Entertainment</option>
                  <option value="subscriptions">📺 Subscriptions (Netflix, etc.)</option>
                  <option value="shopping">🛍️ Personal Shopping</option>
                  <option value="medical">🏥 Medical & Health</option>
                  <option value="cleaning">🧹 Cleaning Services</option>
                  <option value="maintenance">🔧 Home Maintenance</option>
                  <option value="pet">🐕 Pet Expenses</option>
                  <option value="travel">✈️ Travel & Vacation</option>
                  <option value="gifts">🎁 Gifts & Special Occasions</option>
                  <option value="insurance">🛡️ Insurance</option>
                  <option value="other">📝 Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Split Type
                </label>
                <select
                  value={newExpense.splitType}
                  onChange={(e) => setNewExpense({...newExpense, splitType: e.target.value, customSplits: {}})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="equal">Split Equally</option>
                  <option value="percentage">By Percentage</option>
                  <option value="exact">Exact Amounts</option>
                  <option value="shares">By Shares</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Split with (select group members)
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {groupMembers.map((member) => {
                    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
                    const isCurrentUser = member.id === currentUser.id;

                    return (
                      <div key={member.id} className={`p-3 rounded-lg border ${isCurrentUser ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              id={`member-${member.id}`}
                              checked={newExpense.splitWith.includes(member.id) || isCurrentUser}
                              onChange={() => {
                                if (!isCurrentUser) {
                                  toggleMemberInSplit(member.id);
                                  setError(''); 
                                  setSuccessMessage('');
                                }
                              }}
                              disabled={isCurrentUser}
                              className="mr-3 text-blue-600 focus:ring-blue-500"
                            />
                            <label htmlFor={`member-${member.id}`} className={`font-medium ${isCurrentUser ? 'text-blue-600' : 'text-gray-700'}`}>
                              {member.name} {isCurrentUser && '(You - Paying)'}
                            </label>
                          </div>

                          {(newExpense.splitWith.includes(member.id) || isCurrentUser) && (
                            <div className="ml-4">
                              {newExpense.splitType === 'equal' && (
                                <span className={`text-sm font-medium ${isCurrentUser ? 'text-blue-600' : 'text-green-600'}`}>
                                  ${calculateEqualSplit()}
                                </span>
                              )}
                              {newExpense.splitType === 'percentage' && (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    placeholder="0"
                                    value={newExpense.customSplits[member.id] || ''}
                                    onChange={(e) => { updateCustomSplit(member.id, e.target.value); setError(''); setSuccessMessage(''); }}
                                    className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                  />
                                  <span className="text-gray-500 text-sm">%</span>
                                </div>
                              )}
                              {newExpense.splitType === 'exact' && (
                                <div className="flex items-center gap-1">
                                  <span className="text-gray-500 text-sm">$</span>
                                  <input
                                    type="number"
                                    placeholder="0.00"
                                    value={newExpense.customSplits[member.id] || ''}
                                    onChange={(e) => { updateCustomSplit(member.id, e.target.value); setError(''); setSuccessMessage(''); }}
                                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                                    min="0"
                                    step="0.01"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {newExpense.splitType === 'percentage' && (
                  <div className="mt-2 text-sm">
                    <span className={`${getTotalPercentage() === 100 ? 'text-green-600' : 'text-red-600'}`}>
                      Total: {getTotalPercentage().toFixed(1)}% {getTotalPercentage() !== 100 && '(should equal 100%)'}
                    </span>
                  </div>
                )}

                {newExpense.splitType === 'exact' && newExpense.amount && (
                  <div className="mt-2 text-sm">
                    <span className={`${Math.abs(getTotalCustomAmount() - parseFloat(newExpense.amount)) < 0.01 ? 'text-green-600' : 'text-red-600'}`}>
                      Total: ${getTotalCustomAmount().toFixed(2)} / ${parseFloat(newExpense.amount).toFixed(2)}
                      {Math.abs(getTotalCustomAmount() - parseFloat(newExpense.amount)) >= 0.01 && ' (amounts should match total)'}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={newExpense.notes}
                  onChange={(e) => setNewExpense({...newExpense, notes: e.target.value})}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Add any additional details..."
                />
              </div>

              <div className="flex gap-3 pt-6">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Add Expense
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddExpense(false);
                    setNewExpense({
                      description: '', 
                      amount: '', 
                      category: 'household', 
                      splitWith: [],
                      splitType: 'equal', 
                      customSplits: {}, 
                      notes: '', 
                      receipt: null
                    });
                    setError(''); 
                    setSuccessMessage('');
                  }}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Expense Modal */}
      {showEditExpense && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 max-h-screen overflow-y-auto shadow-xl">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Edit Expense</h2>
            {error && <div className="text-red-600 text-sm mb-4 p-3 bg-red-50 rounded-lg">{error}</div>}
            {successMessage && !error && <div className="text-green-600 text-sm mb-4 p-3 bg-green-50 rounded-lg">{successMessage}</div>}
            
            <form onSubmit={handleUpdateExpense} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <input
                  type="text"
                  value={newExpense.description}
                  onChange={(e) => {setNewExpense(prev => ({...prev, description: e.target.value})); setError(''); setSuccessMessage('');}}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter expense description"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={newExpense.amount}
                  onChange={(e) => {setNewExpense(prev => ({...prev, amount: e.target.value})); setError(''); setSuccessMessage('');}}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense({...newExpense, category: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="rent">🏡 Rent & Housing</option>
                  <option value="utilities">⚡ Utilities (Electric, Gas, Water)</option>
                  <option value="internet">📡 Internet & Phone</option>
                  <option value="groceries">🛒 Groceries</option>
                  <option value="household">🧽 Household Supplies</option>
                  <option value="food">🍕 Food & Dining</option>
                  <option value="transportation">🚗 Transportation</option>
                  <option value="parking">🅿️ Parking & Tolls</option>
                  <option value="entertainment">🎬 Entertainment</option>
                  <option value="subscriptions">📺 Subscriptions (Netflix, etc.)</option>
                  <option value="shopping">🛍️ Personal Shopping</option>
                  <option value="medical">🏥 Medical & Health</option>
                  <option value="cleaning">🧹 Cleaning Services</option>
                  <option value="maintenance">🔧 Home Maintenance</option>
                  <option value="pet">🐕 Pet Expenses</option>
                  <option value="travel">✈️ Travel & Vacation</option>
                  <option value="gifts">🎁 Gifts & Special Occasions</option>
                  <option value="insurance">🛡️ Insurance</option>
                  <option value="other">📝 Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={newExpense.notes}
                  onChange={(e) => setNewExpense({...newExpense, notes: e.target.value})}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Add any additional details..."
                />
              </div>

              <div className="flex gap-3 pt-6">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Update Expense
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditExpense(false);
                    setEditingExpense(null);
                    setNewExpense({
                      description: '', amount: '', category: 'household', splitWith: [],
                      splitType: 'equal', customSplits: {}, notes: '', receipt: null
                    });
                    setError(''); setSuccessMessage('');
                  }}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;
