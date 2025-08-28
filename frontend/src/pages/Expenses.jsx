import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api/api';
import MessageChat from './MessageChat'; // Assuming MessageChat component is in the same directory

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
    notes: ''
  });
  const [error, setError] = useState('');
  const [selectedExpenseForChat, setSelectedExpenseForChat] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [expensesRes, balancesRes, membersRes] = await Promise.all([
        expenseAPI.getGroupExpenses(),
        expenseAPI.getGroupBalances(),
        fetch('/api/group/users', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        }).then(res => res.json())
      ]);

      setExpenses(expensesRes.data.expenses || []);
      setBalances(balancesRes.data.balances || {});
      setGroupMembers(membersRes.users || []);
    } catch (error) {
      console.error('Error fetching data:', error);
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

  const calculateSplit = (amount, participants, splitType, customSplits = null) => {
    const numAmount = parseFloat(amount);

    if (splitType === 'equal') {
      const splitAmount = numAmount / participants.length;
      const splits = {};
      let totalAssigned = 0;

      // Assign rounded amounts to all but last participant
      for (let i = 0; i < participants.length - 1; i++) {
        const roundedAmount = parseFloat(splitAmount.toFixed(2));
        splits[participants[i].id] = roundedAmount;
        totalAssigned += roundedAmount;
      }

      // Assign remainder to last participant to ensure total matches
      splits[participants[participants.length - 1].id] = parseFloat((numAmount - totalAssigned).toFixed(2));
      return splits;

    } else if (splitType === 'percentage' && customSplits) {
      const splits = {};
      let totalAssigned = 0;
      const participantIds = participants.map(p => p.id);

      // Validate percentages total 100%
      const totalPercentage = participantIds.reduce((sum, id) => sum + (parseFloat(customSplits[id]) || 0), 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        throw new Error(`Percentages must total 100%. Current total: ${totalPercentage}%`);
      }

      // Calculate splits
      for (let i = 0; i < participantIds.length - 1; i++) {
        const percentage = parseFloat(customSplits[participantIds[i]]) || 0;
        const splitAmount = parseFloat((numAmount * percentage / 100).toFixed(2));
        splits[participantIds[i]] = splitAmount;
        totalAssigned += splitAmount;
      }

      // Assign remainder to last participant
      splits[participantIds[participantIds.length - 1]] = parseFloat((numAmount - totalAssigned).toFixed(2));
      return splits;

    } else if (splitType === 'exact' && customSplits) {
      const splits = {};
      let totalAssigned = 0;

      participants.forEach(participant => {
        const exactAmount = parseFloat(customSplits[participant.id]) || 0;
        splits[participant.id] = parseFloat(exactAmount.toFixed(2));
        totalAssigned += splits[participant.id];
      });

      // Validate exact amounts total matches expense amount
      if (Math.abs(totalAssigned - numAmount) > 0.01) {
        throw new Error(`Exact amounts must total ${numAmount}. Current total: ${totalAssigned}`);
      }

      return splits;

    } else if (splitType === 'shares' && customSplits) {
      const totalShares = participants.reduce((sum, p) => sum + (parseInt(customSplits[p.id]) || 0), 0);
      if (totalShares === 0) throw new Error('Total shares cannot be zero');

      const splits = {};
      let totalAssigned = 0;

      for (let i = 0; i < participants.length - 1; i++) {
        const shares = parseInt(customSplits[participants[i].id]) || 0;
        const splitAmount = parseFloat((numAmount * shares / totalShares).toFixed(2));
        splits[participants[i].id] = splitAmount;
        totalAssigned += splitAmount;
      }

      // Assign remainder to last participant
      splits[participants[participants.length - 1].id] = parseFloat((numAmount - totalAssigned).toFixed(2));
      return splits;
    }

    return {};
  };

  const calculateEqualSplit = () => {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const currentUserId = currentUser.id;

    // Ensure splitWith includes the current user if they are paying and splitType is 'equal'
    const participants = [currentUser.id, ...newExpense.splitWith];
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
    return Object.values(balances)
      .filter(balance => balance.netBalance < 0)
      .reduce((sum, balance) => sum + Math.abs(balance.netBalance), 0);
  };

  const calculateTotalOwedToYou = () => {
    return Object.values(balances)
      .filter(balance => balance.netBalance > 0)
      .reduce((sum, balance) => sum + balance.netBalance, 0);
  };

  const calculateTotalSpent = () => {
    return expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-white">Group Expenses</h1>
          <button
            onClick={() => setShowAddExpense(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors"
          >
            <span>+</span>
            Add Expense
          </button>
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
                      Paid: ${balance.totalPaid.toFixed(2)} | Owes: ${balance.totalOwes.toFixed(2)}
                    </div>
                    <div className={`font-bold ${
                      balance.netBalance > 0 ? 'text-green-400' :
                      balance.netBalance < 0 ? 'text-red-400' : 'text-gray-400'
                    }`}>
                      {balance.netBalance > 0 ? '+' : ''}${balance.netBalance.toFixed(2)}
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
                          <button
                            onClick={() => setSelectedExpenseForChat(expense)}
                            className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                          >
                            💬 Chat
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add Expense Modal */}
        {showAddExpense && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4 border border-gray-700 max-h-screen overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">Add Expense</h2>
              <form onSubmit={handleAddExpense} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newExpense.description}
                    onChange={(e) => setNewExpense(prev => ({...prev, description: e.target.value}))}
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
                    onChange={(e) => setNewExpense(prev => ({...prev, amount: e.target.value}))}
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
                              id={`member-${member.id}`}
                              checked={newExpense.splitWith.includes(member.id)}
                              onChange={() => toggleMemberInSplit(member.id)}
                              className="mr-2 text-green-600 focus:ring-green-500"
                            />
                            <label htmlFor={`member-${member.id}`} className="text-gray-300 font-medium">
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
                                    onChange={(e) => updateCustomSplit(member.id, e.target.value)}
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
                                    onChange={(e) => updateCustomSplit(member.id, e.target.value)}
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
                                onChange={(e) => updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value)}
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
                                onChange={(e) => updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value)}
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
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg transition-colors"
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
              <form onSubmit={handleUpdateExpense} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newExpense.description}
                    onChange={(e) => setNewExpense(prev => ({...prev, description: e.target.value}))}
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
                    onChange={(e) => setNewExpense(prev => ({...prev, amount: e.target.value}))}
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
                              onChange={() => toggleMemberInSplit(member.id)}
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
                                    onChange={(e) => updateCustomSplit(member.id, e.target.value)}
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
                                    onChange={(e) => updateCustomSplit(member.id, e.target.value)}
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
                                onChange={(e) => updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value)}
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
                                onChange={(e) => updateCustomSplit(JSON.parse(localStorage.getItem('user') || '{}').id, e.target.value)}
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
                        description: '',
                        amount: '',
                        category: 'household',
                        splitWith: [],
                        splitType: 'equal',
                        customSplits: {},
                        notes: '',
                        receipt: null
                      });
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

        {/* Expense Chat Modal */}
        {selectedExpenseForChat && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-3/4 overflow-y-auto border border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">Expense Discussion</h2>
                <button
                  onClick={() => setSelectedExpenseForChat(null)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  ✕
                </button>
              </div>
              <MessageChat
                relatedType="expense"
                relatedId={selectedExpenseForChat.id}
                title={selectedExpenseForChat.description}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Expenses;