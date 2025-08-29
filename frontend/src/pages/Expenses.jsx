import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api/api';
import config from '../config'; // Assuming config is available for API_BASE_URL

function Expenses() {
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

  // Dummy state for the old handleSubmit logic (to be replaced)
  const [submitting, setSubmitting] = useState(false);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('groceries');
  const [paidBy, setPaidBy] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(''); // Clear previous errors

      const [expensesRes, balancesRes, membersRes] = await Promise.all([
        expenseAPI.getGroupExpenses(),
        expenseAPI.getGroupBalances(),
        fetch('/api/group/users', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        }).then(res => {
          if (!res.ok) throw new Error('Failed to fetch group members');
          return res.json();
        })
      ]);

      console.log('Expenses response:', expensesRes);
      console.log('Balances response:', balancesRes);
      console.log('Members response:', membersRes);

      // Handle response structures
      const expenses = expensesRes.data?.expenses || [];
      const balances = balancesRes.data?.balances || {};
      const members = membersRes.data?.users || membersRes.users || [];

      console.log('Setting expenses:', expenses.length, 'items');
      console.log('Setting balances:', Object.keys(balances).length, 'users');
      console.log('Setting members:', members.length, 'members');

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

  const handleAddExpense = async (e) => {
    e.preventDefault();
    // Basic validation for description and amount
    if (!newExpense.description.trim() || !newExpense.amount || parseFloat(newExpense.amount) <= 0) {
      setError('Description and a valid amount are required.');
      window.showToast?.('Description and a valid amount are required.', 'error');
      return;
    }

    try {
      const expenseData = {
        description: newExpense.description.trim(),
        amount: parseFloat(newExpense.amount), // Ensure amount is a number
        category: newExpense.category,
        splitType: newExpense.splitType,
        splitWith: newExpense.splitWith,
        customSplits: newExpense.customSplits,
        notes: newExpense.notes
      };

      console.log('Sending expense data:', expenseData);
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
      window.showToast?.('Expense added successfully!', 'success');
    } catch (error) {
      console.error('Error adding expense:', error);
      // Check if the error is from the API indicating missing fields
      if (error.response && error.response.data && error.response.data.error) {
        setError(error.response.data.error);
        window.showToast?.(error.response.data.error, 'error');
      } else {
        setError('Failed to add expense');
        window.showToast?.('Failed to add expense', 'error');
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
      splitType: expense.split_type,
      customSplits: expense.custom_splits || {},
      notes: expense.notes || '',
      receipt: null // Reset receipt for edit
    });
    setShowEditExpense(true);
  };

  const handleUpdateExpense = async (e) => {
    e.preventDefault();
    // Basic validation for description and amount
    if (!newExpense.description.trim() || !newExpense.amount || parseFloat(newExpense.amount) <= 0) {
      setError('Description and a valid amount are required.');
      window.showToast?.('Description and a valid amount are required.', 'error');
      return;
    }

    try {
      const expenseData = {
        description: newExpense.description.trim(),
        amount: parseFloat(newExpense.amount), // Ensure amount is a number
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
    // Ensure splitWith includes the current user if they are paying and splitType is 'equal'
    const participants = [JSON.parse(localStorage.getItem('user') || '{}').id, ...newExpense.splitWith];
    const uniqueParticipants = [...new Set(participants)];

    if (newExpense.amount) {
      const totalAmount = parseFloat(newExpense.amount);
      const numParticipants = uniqueParticipants.length;

      if (numParticipants === 0) return '0.00'; // Avoid division by zero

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

  // --- AI Feature Functions ---

  // Mock fetchExpenses for the old handleSubmit logic, as the new one is passed directly
  const fetchExpenses = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/expense`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setExpenses(data.expenses);
      }
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const handleAIAnalysis = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/expense/analysis/month`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAiAnalysis(data.data);
        setShowAiAnalysis(true);
      } else {
        // Handle non-ok responses, e.g., server error or no data
        console.error('Failed to fetch AI analysis:', response.status, response.statusText);
        setError('Failed to generate AI analysis. Please try again later.');
        window.showToast?.('Failed to generate AI analysis. Please try again later.', 'error');
      }
    } catch (error) {
      console.error('Error fetching AI analysis:', error);
      setError('Failed to generate AI analysis');
      window.showToast?.('Failed to generate AI analysis', 'error');
    }
  };

  // Replace the old handleSubmit with the new one that includes AI categorization
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const token = localStorage.getItem('authToken');

      // Get AI categorization suggestion if description is provided
      let finalCategory = category;
      if (description && description.length > 3) {
        try {
          const categorizationResponse = await fetch(`${config.API_BASE_URL}/expense/categorize`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              description,
              amount: parseFloat(amount)
            })
          });

          if (categorizationResponse.ok) {
            const { data } = await categorizationResponse.json();
            if (data.confidence > 60) {
              finalCategory = data.suggestedCategory;
              setSuccessMessage(`AI suggested category: ${data.suggestedCategory} (${Math.round(data.confidence)}% confidence)`);
            }
          }
        } catch (aiError) {
          console.log('AI categorization failed, using manual category');
        }
      }

      const expenseData = {
        description,
        amount: parseFloat(amount),
        category: finalCategory,
        paidBy: parseInt(paidBy),
        splitMembers: selectedMembers.length > 0 ? selectedMembers : [parseInt(paidBy)]
      };

      const response = await fetch(`${config.API_BASE_URL}/expense`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(expenseData)
      });

      if (response.ok) {
        setDescription('');
        setAmount('');
        setCategory('groceries');
        setPaidBy('');
        setSelectedMembers([]);
        fetchExpenses();
        setShowAddForm(false);
        if (!successMessage) { // Only show default success if AI didn't set one
          setSuccessMessage('Expense added successfully!');
        }
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add expense');
      }
    } catch (error) {
      console.error('Error adding expense:', error);
      setError(error.message || 'Failed to add expense. Please try again.');
      window.showToast?.(error.message || 'Failed to add expense. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-white">Group Expenses</h1>
          <div className="flex items-center">
            <button
              onClick={() => setShowAddExpense(!showAddExpense)}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors mr-3"
            >
              <span>+</span>
              Add Expense
            </button>
            <button
              onClick={handleAIAnalysis}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center"
            >
              🤖 AI Analysis
            </button>
          </div>
        </div>

        {/* Balance Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-r from-green-600/20 to-green-500/20 border border-green-500/30 rounded-xl p-6">
            <div className="text-2xl font-bold text-green-400">
              ${calculateTotalOwedToYou().toFixed(2)}
            </div>
            <div className="text-sm text-gray-300">You are owed</div>
          </div>
          <div className={`rounded-xl p-6 ${
            calculateTotalOwed() > 0
              ? 'bg-gradient-to-r from-red-600/20 to-red-500/20 border border-red-500/30'
              : 'bg-gradient-to-r from-gray-600/20 to-gray-500/20 border border-gray-500/30'
          }`}>
            <div className={`text-2xl font-bold ${
              calculateTotalOwed() > 0 ? 'text-red-400' : 'text-gray-400'
            }`}>
              ${Math.abs(calculateTotalOwed()).toFixed(2)}
            </div>
            <div className="text-sm text-gray-300">
              {calculateTotalOwed() > 0 ? 'You owe' : 'No outstanding debt'}
            </div>
          </div>
          <div className="bg-gradient-to-r from-blue-600/20 to-blue-500/20 border border-blue-500/30 rounded-xl p-6">
            <div className="text-2xl font-bold text-blue-400">
              ${calculateTotalSpent().toFixed(2)}
            </div>
            <div className="text-sm text-gray-300">Total group spent</div>
          </div>
        </div>

        {/* Group Balances */}
        {Object.keys(balances).length > 0 && (
          <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50 mb-8">
            <h2 className="text-xl font-semibold text-white mb-4">Group Balances</h2>
            <div className="space-y-3">
              {Object.entries(balances).map(([userId, balance]) => (
                <div key={userId} className="flex justify-between items-center p-3 bg-gray-700/30 rounded-lg">
                  <div className="text-white font-medium">{balance.name}</div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm text-gray-400">
                      Paid: ${balance.totalPaid.toFixed(2)} | Share: ${balance.totalOwes.toFixed(2)}
                    </div>
                    <div className={`font-bold ${
                      balance.netBalance > 0 ? 'text-green-400' :
                      balance.netBalance < 0 ? 'text-red-400' : 'text-gray-400'
                    }`}>
                      {balance.netBalance > 0
                        ? `Gets back $${balance.netBalance.toFixed(2)}`
                        : balance.netBalance < 0
                          ? `Owes $${Math.abs(balance.netBalance).toFixed(2)}`
                          : 'Even'
                      }
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expense List */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
          <h2 className="text-xl font-semibold text-white mb-4">Recent Expenses</h2>
          {loading ? (
            <div className="text-center py-8">Loading expenses...</div>
          ) : expenses.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">💳</div>
              <p className="text-gray-400 text-lg">No expenses yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {expenses.map((expense) => {
                const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
                const canEdit = expense.paid_by === currentUser.id;

                return (
                  <div key={expense.id} className="bg-gray-700/50 rounded-lg p-4 border border-gray-600/30">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-white">{expense.description}</h3>
                        <p className="text-sm text-gray-400">
                          Paid by {expense.paid_by_name} • {expense.category}
                        </p>
                        {expense.notes && (
                          <p className="text-xs text-gray-500 mt-1">{expense.notes}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-green-400">${parseFloat(expense.amount).toFixed(2)}</div>
                        <div className="text-xs text-gray-400">
                          {expense.split_type === 'equal'
                            ? `Split equally ${expense.split_with?.length + 1 || 1} ways`
                            : expense.split_type === 'percentage'
                            ? 'Split by percentage'
                            : expense.split_type === 'exact'
                            ? 'Split by exact amounts'
                            : 'Split by shares'
                          }
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(expense.created_at).toLocaleDateString()}
                        </div>
                        <div className="flex gap-2 mt-2">
                          {canEdit && (
                            <button
                              onClick={() => handleEditExpense(expense)}
                              className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded transition-colors"
                            >
                              Edit
                            </button>
                          )}
                          {canEdit && (
                            <button
                              onClick={() => handleDeleteExpense(expense.id)}
                              className="px-2 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AI Analysis Modal */}
        {showAiAnalysis && aiAnalysis && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-white flex items-center">
                  🤖 AI Spending Analysis
                </h3>
                <button
                  onClick={() => setShowAiAnalysis(false)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                {/* Insights */}
                {aiAnalysis.insights && aiAnalysis.insights.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-green-400 mb-2">💡 Key Insights</h4>
                    {aiAnalysis.insights.map((insight, index) => (
                      <div key={index} className={`p-3 rounded mb-2 ${
                        insight.severity === 'warning' ? 'bg-yellow-900 text-yellow-200' : 'bg-blue-900 text-blue-200'
                      }`}>
                        {insight.message}
                      </div>
                    ))}
                  </div>
                )}

                {/* Recommendations */}
                {aiAnalysis.recommendations && aiAnalysis.recommendations.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-purple-400 mb-2">🎯 AI Recommendations</h4>
                    {aiAnalysis.recommendations.map((rec, index) => (
                      <div key={index} className="p-3 bg-purple-900 text-purple-200 rounded mb-2">
                        <div className="font-medium">{rec.message}</div>
                        {rec.currentAmount && (
                          <div className="text-sm mt-1">
                            Current: ${rec.currentAmount.toFixed(2)} → Suggested: ${rec.suggestedAmount.toFixed(2)}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Spending Patterns */}
                {aiAnalysis.patterns && (
                  <div>
                    <h4 className="font-semibold text-cyan-400 mb-2">📊 Spending Patterns</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Category Breakdown */}
                      {aiAnalysis.patterns.byCategory && (
                        <div className="bg-gray-700 p-3 rounded">
                          <h5 className="font-medium text-white mb-2">By Category</h5>
                          {Object.entries(aiAnalysis.patterns.byCategory).map(([category, amount]) => (
                            <div key={category} className="flex justify-between text-sm">
                              <span className="capitalize">{category}</span>
                              <span>${amount.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Anomalies */}
                {aiAnalysis.anomalies && aiAnalysis.anomalies.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-red-400 mb-2">⚠️ Detected Anomalies</h4>
                    {aiAnalysis.anomalies.map((anomaly, index) => (
                      <div key={index} className="p-3 bg-red-900 text-red-200 rounded mb-2">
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
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4 border border-gray-700 max-h-screen overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">Add Expense</h2>
              {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
              {successMessage && !error && <div className="text-green-500 text-sm mb-4">{successMessage}</div>}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => { setDescription(e.target.value); setError(''); setSuccessMessage(''); }}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                    placeholder="Enter expense description"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => { setAmount(e.target.value); setError(''); setSuccessMessage(''); }}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                    placeholder="0.00"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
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
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Split Type
                  </label>
                  <select
                    value={newExpense.splitType}
                    onChange={(e) => setNewExpense({...newExpense, splitType: e.target.value, customSplits: {}})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                  >
                    <option value="equal">Split Equally</option>
                    <option value="percentage">By Percentage</option>
                    <option value="exact">Exact Amounts</option>
                    <option value="shares">By Shares</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Split with (select group members)
                  </label>
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {groupMembers.map((member) => (
                      <div key={member.id} className="bg-gray-700/30 p-3 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              id={`member-${member.id}`}
                              checked={selectedMembers.includes(member.id)}
                              onChange={() => {
                                setSelectedMembers(prev => prev.includes(member.id) ? prev.filter(id => id !== member.id) : [...prev, member.id]);
                                setError(''); setSuccessMessage('');
                              }}
                              className="mr-2 text-green-600 focus:ring-green-500"
                            />
                            <label htmlFor={`member-${member.id}`} className="text-gray-300 font-medium">
                              {member.name}
                            </label>
                          </div>

                          {selectedMembers.includes(member.id) && (
                            <div className="ml-4">
                              {newExpense.splitType === 'equal' && (
                                <span className="text-green-400 text-sm">
                                  ${(parseFloat(amount) / (selectedMembers.length + 1)).toFixed(2)} {/* Simplified for example */}
                                </span>
                              )}
                              {newExpense.splitType === 'percentage' && (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    placeholder="0"
                                    value={newExpense.customSplits[member.id] || ''}
                                    onChange={(e) => { updateCustomSplit(member.id, e.target.value); setError(''); setSuccessMessage(''); }}
                                    className="w-16 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                  />
                                  <span className="text-gray-400 text-sm">%</span>
                                </div>
                              )}
                              {newExpense.splitType === 'exact' && (
                                <div className="flex items-center gap-1">
                                  <span className="text-gray-400 text-sm">$</span>
                                  <input
                                    type="number"
                                    placeholder="0.00"
                                    value={newExpense.customSplits[member.id] || ''}
                                    onChange={(e) => { updateCustomSplit(member.id, e.target.value); setError(''); setSuccessMessage(''); }}
                                    className="w-20 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                    min="0"
                                    step="0.01"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Current user (payer) - always included */}
                    <div className="bg-blue-700/20 p-3 rounded-lg border border-blue-500/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <span className="text-blue-400 font-medium">You (Paying)</span>
                        </div>
                        <div className="ml-4">
                          {newExpense.splitType === 'equal' && (
                            <span className="text-blue-400 text-sm">
                              ${(parseFloat(amount) / (selectedMembers.length + 1)).toFixed(2)} {/* Simplified for example */}
                            </span>
                          )}
                          {newExpense.splitType === 'percentage' && (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                placeholder="0"
                                value={newExpense.customSplits[JSON.parse(localStorage.getItem('user') || '{}').id] || ''}
                                onChange={(e) => { updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value); setError(''); setSuccessMessage(''); }}
                                className="w-16 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                min="0"
                                max="100"
                                step="0.1"
                              />
                              <span className="text-gray-400 text-sm">%</span>
                            </div>
                          )}
                          {newExpense.splitType === 'exact' && (
                            <div className="flex items-center gap-1">
                              <span className="text-gray-400 text-sm">$</span>
                              <input
                                type="number"
                                placeholder="0.00"
                                value={newExpense.customSplits[JSON.parse(localStorage.getItem('user') || '{}').id] || ''}
                                onChange={(e) => { updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value); setError(''); setSuccessMessage(''); }}
                                className="w-20 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                min="0"
                                step="0.01"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Split validation messages */}
                  {newExpense.splitType === 'percentage' && (
                    <div className="mt-2 text-sm">
                      <span className={`${getTotalPercentage() === 100 ? 'text-green-400' : 'text-red-400'}`}>
                        Total: {getTotalPercentage().toFixed(1)}% {getTotalPercentage() !== 100 && '(should equal 100%)'}
                      </span>
                    </div>
                  )}

                  {newExpense.splitType === 'exact' && amount && (
                    <div className="mt-2 text-sm">
                      <span className={`${Math.abs(getTotalCustomAmount() - parseFloat(amount)) < 0.01 ? 'text-green-400' : 'text-red-400'}`}>
                        Total: ${getTotalCustomAmount().toFixed(2)} / ${parseFloat(amount).toFixed(2)}
                        {Math.abs(getTotalCustomAmount() - parseFloat(amount)) >= 0.01 && ' (amounts should match total)'}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Receipt (optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setNewExpense({...newExpense, receipt: e.target.files[0]})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Notes (optional)
                  </label>
                  <textarea
                    value={newExpense.notes}
                    onChange={(e) => setNewExpense({...newExpense, notes: e.target.value})}
                    rows="2"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500 resize-none"
                    placeholder="Add any additional details..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg transition-colors"
                  >
                    Add Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddExpense(false);
                      setNewExpense({
                        description: '', amount: '', category: 'household', splitWith: [],
                        splitType: 'equal', customSplits: {}, notes: '', receipt: null
                      });
                      setDescription(''); setAmount(''); setCategory('groceries'); setPaidBy(''); setSelectedMembers([]); setError(''); setSuccessMessage('');
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg transition-colors"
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
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4 border border-gray-700 max-h-screen overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">Edit Expense</h2>
              {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
              {successMessage && !error && <div className="text-green-500 text-sm mb-4">{successMessage}</div>}
              <form onSubmit={handleUpdateExpense} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newExpense.description}
                    onChange={(e) => {setNewExpense(prev => ({...prev, description: e.target.value})); setError(''); setSuccessMessage('');}}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                    placeholder="Enter expense description"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={newExpense.amount}
                    onChange={(e) => {setNewExpense(prev => ({...prev, amount: e.target.value})); setError(''); setSuccessMessage('');}}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                    placeholder="0.00"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Category
                  </label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({...newExpense, category: e.target.value})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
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
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Split Type
                  </label>
                  <select
                    value={newExpense.splitType}
                    onChange={(e) => setNewExpense({...newExpense, splitType: e.target.value, customSplits: {}})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                  >
                    <option value="equal">Split Equally</option>
                    <option value="percentage">By Percentage</option>
                    <option value="exact">Exact Amounts</option>
                    <option value="shares">By Shares</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Split with (select group members)
                  </label>
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {groupMembers.map((member) => (
                      <div key={member.id} className="bg-gray-700/30 p-3 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              id={`edit-member-${member.id}`}
                              checked={newExpense.splitWith.includes(member.id)}
                              onChange={() => { toggleMemberInSplit(member.id); setError(''); setSuccessMessage(''); }}
                              className="mr-2 text-green-600 focus:ring-green-500"
                            />
                            <label htmlFor={`edit-member-${member.id}`} className="text-gray-300 font-medium">
                              {member.name}
                            </label>
                          </div>

                          {newExpense.splitWith.includes(member.id) && (
                            <div className="ml-4">
                              {newExpense.splitType === 'equal' && (
                                <span className="text-green-400 text-sm">
                                  ${calculateEqualSplit()}
                                </span>
                              )}
                              {newExpense.splitType === 'percentage' && (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    placeholder="0"
                                    value={newExpense.customSplits[member.id] || ''}
                                    onChange={(e) => {updateCustomSplit(member.id, e.target.value); setError(''); setSuccessMessage('');}}
                                    className="w-16 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                  />
                                  <span className="text-gray-400 text-sm">%</span>
                                </div>
                              )}
                              {newExpense.splitType === 'exact' && (
                                <div className="flex items-center gap-1">
                                  <span className="text-gray-400 text-sm">$</span>
                                  <input
                                    type="number"
                                    placeholder="0.00"
                                    value={newExpense.customSplits[member.id] || ''}
                                    onChange={(e) => {updateCustomSplit(member.id, e.target.value); setError(''); setSuccessMessage('');}}
                                    className="w-20 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                    min="0"
                                    step="0.01"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Current user (payer) - always included */}
                    <div className="bg-blue-700/20 p-3 rounded-lg border border-blue-500/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <span className="text-blue-400 font-medium">You (Paying)</span>
                        </div>
                        <div className="ml-4">
                          {newExpense.splitType === 'equal' && (
                            <span className="text-blue-400 text-sm">
                              ${calculateEqualSplit()}
                            </span>
                          )}
                          {newExpense.splitType === 'percentage' && (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                placeholder="0"
                                value={newExpense.customSplits[JSON.parse(localStorage.getItem('user') || '{}').id] || ''}
                                onChange={(e) => {updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value); setError(''); setSuccessMessage('');}}
                                className="w-16 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                min="0"
                                max="100"
                                step="0.1"
                              />
                              <span className="text-gray-400 text-sm">%</span>
                            </div>
                          )}
                          {newExpense.splitType === 'exact' && (
                            <div className="flex items-center gap-1">
                              <span className="text-gray-400 text-sm">$</span>
                              <input
                                type="number"
                                placeholder="0.00"
                                value={newExpense.customSplits[JSON.parse(localStorage.getItem('user') || '{}').id] || ''}
                                onChange={(e) => {updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value); setError(''); setSuccessMessage('');}}
                                className="w-20 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                                min="0"
                                step="0.01"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Split validation messages */}
                  {newExpense.splitType === 'percentage' && (
                    <div className="mt-2 text-sm">
                      <span className={`${getTotalPercentage() === 100 ? 'text-green-400' : 'text-red-400'}`}>
                        Total: {getTotalPercentage().toFixed(1)}% {getTotalPercentage() !== 100 && '(should equal 100%)'}
                      </span>
                    </div>
                  )}

                  {newExpense.splitType === 'exact' && newExpense.amount && (
                    <div className="mt-2 text-sm">
                      <span className={`${Math.abs(getTotalCustomAmount() - parseFloat(newExpense.amount)) < 0.01 ? 'text-green-400' : 'text-red-400'}`}>
                        Total: ${getTotalCustomAmount().toFixed(2)} / ${parseFloat(newExpense.amount).toFixed(2)}
                        {Math.abs(getTotalCustomAmount() - parseFloat(newExpense.amount)) >= 0.01 && ' (amounts should match total)'}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Receipt (optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setNewExpense({...newExpense, receipt: e.target.files[0]})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Notes (optional)
                  </label>
                  <textarea
                    value={newExpense.notes}
                    onChange={(e) => setNewExpense({...newExpense, notes: e.target.value})}
                    rows="2"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500 resize-none"
                    placeholder="Add any additional details..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition-colors"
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
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        </div>
    </div>
  );
}

export default Expenses;