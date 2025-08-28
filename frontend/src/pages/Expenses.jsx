
import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api/api';

function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: 'household',
    splitWith: [],
    splitType: 'equal',
    notes: ''
  });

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
    try {
      await expenseAPI.createExpense(newExpense);
      setShowAddExpense(false);
      setNewExpense({
        description: '',
        amount: '',
        category: 'household',
        splitWith: [],
        splitType: 'equal',
        notes: ''
      });
      fetchData();
      window.showToast?.('Expense added successfully!', 'success');
    } catch (error) {
      console.error('Error adding expense:', error);
      window.showToast?.('Failed to add expense', 'error');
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
          <div className="bg-gradient-to-r from-red-600/20 to-red-500/20 border border-red-500/30 rounded-xl p-6">
            <div className="text-2xl font-bold text-red-400">
              ${calculateTotalOwed().toFixed(2)}
            </div>
            <div className="text-sm text-gray-300">You owe</div>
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
              {expenses.map((expense) => (
                <div key={expense.id} className="bg-gray-700/50 rounded-lg p-4 border border-gray-600/30">
                  <div className="flex justify-between items-start">
                    <div>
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
                        Split {expense.split_with?.length + 1 || 1} ways
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(expense.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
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
                    onChange={(e) => setNewExpense({...newExpense, description: e.target.value})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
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
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({...newExpense, amount: e.target.value})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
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
                    <option value="household">Household</option>
                    <option value="groceries">Groceries</option>
                    <option value="utilities">Utilities</option>
                    <option value="entertainment">Entertainment</option>
                    <option value="transport">Transport</option>
                    <option value="food">Food & Dining</option>
                    <option value="shopping">Shopping</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Split with (select group members)
                  </label>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {groupMembers.map((member) => (
                      <div key={member.id} className="flex items-center">
                        <input
                          type="checkbox"
                          id={`member-${member.id}`}
                          checked={newExpense.splitWith.includes(member.id)}
                          onChange={() => toggleMemberInSplit(member.id)}
                          className="mr-2 text-green-600 focus:ring-green-500"
                        />
                        <label htmlFor={`member-${member.id}`} className="text-gray-300">
                          {member.name}
                        </label>
                      </div>
                    ))}
                  </div>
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
                    onClick={() => setShowAddExpense(false)}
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
