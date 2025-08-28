
import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api/api';

function Budget() {
  const [budgets, setBudgets] = useState({});
  const [newBudget, setNewBudget] = useState({ category: '', amount: '', period: 'monthly' });
  const [spending, setSpending] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBudgets();
    fetchSpending();
  }, []);

  const fetchBudgets = async () => {
    try {
      const response = await expenseAPI.getBudgets();
      setBudgets(response.data.budgets || {});
    } catch (error) {
      console.error('Error fetching budgets:', error);
    }
  };

  const fetchSpending = async () => {
    try {
      const response = await expenseAPI.getSpendingByCategory('month');
      setSpending(response.data.spending || {});
    } catch (error) {
      console.error('Error fetching spending:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    try {
      await expenseAPI.createBudget(newBudget);
      setNewBudget({ category: '', amount: '', period: 'monthly' });
      fetchBudgets();
      window.showToast?.('Budget created successfully!', 'success');
    } catch (error) {
      console.error('Error creating budget:', error);
      window.showToast?.('Failed to create budget', 'error');
    }
  };

  const getBudgetStatus = (category) => {
    const budget = budgets[category];
    const spent = spending[category] || 0;
    
    if (!budget) return null;
    
    const percentage = (spent / budget.amount) * 100;
    let status = 'good';
    let color = 'green';
    
    if (percentage > 100) {
      status = 'over';
      color = 'red';
    } else if (percentage > 80) {
      status = 'warning';
      color = 'yellow';
    }
    
    return { percentage: Math.min(percentage, 100), status, color, spent, budget: budget.amount };
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-white">Loading budgets...</div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-white">Budget Management</h1>
        </div>

        {/* Create Budget Form */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50 mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">Create New Budget</h2>
          <form onSubmit={handleCreateBudget} className="flex gap-4">
            <select
              value={newBudget.category}
              onChange={(e) => setNewBudget({...newBudget, category: e.target.value})}
              className="bg-gray-700 border border-gray-600 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
              required
            >
              <option value="">Select Category</option>
              <option value="groceries">Groceries</option>
              <option value="utilities">Utilities</option>
              <option value="entertainment">Entertainment</option>
              <option value="transportation">Transportation</option>
              <option value="food">Food & Dining</option>
              <option value="household">Household</option>
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Budget Amount"
              value={newBudget.amount}
              onChange={(e) => setNewBudget({...newBudget, amount: e.target.value})}
              className="bg-gray-700 border border-gray-600 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
              required
            />
            <select
              value={newBudget.period}
              onChange={(e) => setNewBudget({...newBudget, period: e.target.value})}
              className="bg-gray-700 border border-gray-600 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
            <button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Create Budget
            </button>
          </form>
        </div>

        {/* Budget Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(budgets).map(([category, budget]) => {
            const status = getBudgetStatus(category);
            if (!status) return null;

            return (
              <div key={category} className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-white capitalize">{category}</h3>
                  <span className="text-sm text-gray-400">{budget.period}</span>
                </div>
                
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-300">Spent: ${status.spent.toFixed(2)}</span>
                    <span className="text-gray-300">Budget: ${status.budget.toFixed(2)}</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-3">
                    <div 
                      className={`h-3 rounded-full ${
                        status.color === 'green' ? 'bg-green-500' :
                        status.color === 'yellow' ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${status.percentage}%` }}
                    />
                  </div>
                  <div className="text-center mt-2">
                    <span className={`text-sm font-medium ${
                      status.color === 'green' ? 'text-green-400' :
                      status.color === 'yellow' ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {status.percentage.toFixed(1)}% used
                    </span>
                  </div>
                </div>

                {status.status === 'over' && (
                  <div className="text-red-400 text-sm font-medium">
                    Over budget by ${(status.spent - status.budget).toFixed(2)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Budget;
