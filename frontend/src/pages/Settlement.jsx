
import React, { useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { expenseAPI } from '../api/api.js';

function Settlement() {
  const { user, isAuthenticated } = useAuth();
  const [balances, setBalances] = useState({});
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBalances = useCallback(async () => {
    try {
      setError('');
      const response = await expenseAPI.getGroupBalances();
      const balanceData = response.data?.balances || {};
      setBalances(balanceData);
      calculateOptimalSettlements(balanceData);
    } catch (error) {
      console.error('Error fetching balances:', error);
      setError('Failed to load balances');
    } finally {
      setLoading(false);
    }
  }, []);

  const calculateOptimalSettlements = (balances) => {
    const creditors = [];
    const debtors = [];

    Object.entries(balances).forEach(([userId, balance]) => {
      if (balance.netBalance > 0.01) {
        creditors.push({ 
          userId, 
          name: balance.name,
          amount: balance.netBalance 
        });
      } else if (balance.netBalance < -0.01) {
        debtors.push({ 
          userId, 
          name: balance.name,
          amount: Math.abs(balance.netBalance) 
        });
      }
    });

    const settlements = [];
    let i = 0, j = 0;

    while (i < creditors.length && j < debtors.length) {
      const creditor = creditors[i];
      const debtor = debtors[j];

      const settleAmount = Math.min(creditor.amount, debtor.amount);

      settlements.push({
        from: debtor.userId,
        fromName: debtor.name,
        to: creditor.userId,
        toName: creditor.name,
        amount: parseFloat(settleAmount.toFixed(2))
      });

      creditor.amount -= settleAmount;
      debtor.amount -= settleAmount;

      if (creditor.amount < 0.01) i++;
      if (debtor.amount < 0.01) j++;
    }

    setSettlements(settlements);
  };

  const markSettlementPaid = async (settlement) => {
    try {
      const response = await fetch('/api/settlements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          fromUserId: settlement.from,
          toUserId: settlement.to,
          amount: settlement.amount,
          notes: `Settlement payment from ${settlement.fromName} to ${settlement.toName}`
        })
      });

      if (response.ok) {
        window.showToast?.('Settlement recorded successfully!', 'success');
        fetchBalances(); // Refresh balances
      } else {
        throw new Error('Failed to record settlement');
      }
    } catch (error) {
      console.error('Error recording settlement:', error);
      window.showToast?.('Failed to record settlement', 'error');
    }
  };

  // Fetch balances on component mount
  React.useEffect(() => {
    if (isAuthenticated) {
      fetchBalances();
    }
  }, [isAuthenticated, fetchBalances]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view settlements</div>
          <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading settlements...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-3xl font-bold text-white mb-8">Settle Up</h1>

        {error && (
          <div className="bg-red-600 text-white p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Current Balances */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">Current Balances</h2>
          {Object.keys(balances).length === 0 ? (
            <p className="text-gray-400">No balance data available</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(balances).map(([userId, balance]) => (
                <div key={userId} className="flex justify-between items-center">
                  <span className="text-gray-300">{balance.name}</span>
                  <div className="text-right">
                    <span className={`font-semibold ${
                      balance.netBalance > 0 ? 'text-green-400' : 
                      balance.netBalance < 0 ? 'text-red-400' : 'text-gray-400'
                    }`}>
                      {balance.netBalance > 0 ? 'Gets back ' : balance.netBalance < 0 ? 'Owes ' : 'Even '}
                      ${Math.abs(balance.netBalance).toFixed(2)}
                    </span>
                    <div className="text-xs text-gray-500">
                      Paid: ${balance.totalPaid.toFixed(2)} | Share: ${balance.totalOwes.toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optimal Settlements */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Suggested Settlements</h2>
          {settlements.length === 0 ? (
            <p className="text-gray-400">All balances are settled! 🎉</p>
          ) : (
            <div className="space-y-4">
              {settlements.map((settlement, index) => (
                <div key={index} className="bg-gray-700 rounded-lg p-4 flex justify-between items-center">
                  <div className="text-white">
                    <span className="font-semibold">{settlement.fromName}</span>
                    <span className="mx-2">→</span>
                    <span className="font-semibold">{settlement.toName}</span>
                    <div className="text-sm text-gray-400">Amount: ${settlement.amount.toFixed(2)}</div>
                  </div>
                  <button
                    onClick={() => markSettlementPaid(settlement)}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
                  >
                    Mark as Paid
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Settlement;
