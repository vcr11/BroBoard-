import React, { useState, useCallback } from 'react';
import { expenseAPI } from '../api/api';

function Settlement() {
  const [balances, setBalances] = useState({});
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBalances = useCallback(async () => {
    try {
      const response = await expenseAPI.getGroupBalances();
      setBalances(response.data.balances);
      calculateOptimalSettlements(response.data.balances);
    } catch (error) {
      console.error('Error fetching balances:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const calculateOptimalSettlements = (balances) => {
    const creditors = [];
    const debtors = [];

    Object.entries(balances).forEach(([userId, balance]) => {
      if (balance > 0.01) {
        creditors.push({ userId, amount: balance });
      } else if (balance < -0.01) {
        debtors.push({ userId, amount: Math.abs(balance) });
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
        to: creditor.userId,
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
      await expenseAPI.recordSettlement(settlement);
      fetchBalances(); // Refresh balances
    } catch (error) {
      console.error('Error recording settlement:', error);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-white">Loading settlements...</div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-gray-900 py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-3xl font-bold text-white mb-8">Settle Up</h1>

        {/* Current Balances */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">Current Balances</h2>
          <div className="space-y-2">
            {Object.entries(balances).map(([userId, balance]) => (
              <div key={userId} className="flex justify-between items-center">
                <span className="text-gray-300">User {userId}</span>
                <span className={`font-semibold ${balance > 0 ? 'text-green-400' : balance < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                  ${Math.abs(balance).toFixed(2)} {balance > 0 ? 'owed' : balance < 0 ? 'owes' : 'settled'}
                </span>
              </div>
            ))}
          </div>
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
                    <span className="font-semibold">User {settlement.from}</span>
                    <span className="mx-2">→</span>
                    <span className="font-semibold">User {settlement.to}</span>
                    <div className="text-sm text-gray-400">Amount: ${settlement.amount}</div>
                  </div>
                  <button
                    onClick={() => markSettlementPaid(settlement)}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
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
import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const Settlement = () => {
  const { isAuthenticated } = useAuth();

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

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">⚖️ Settlement</h1>
          <p className="text-gray-300 text-lg">Settle up group expenses</p>
        </div>

        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">💳</div>
          <h2 className="text-2xl font-bold text-white mb-4">No Outstanding Balances</h2>
          <p className="text-gray-300 mb-6">
            All expenses are settled up! Add some expenses to see settlement options.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Settlement;
