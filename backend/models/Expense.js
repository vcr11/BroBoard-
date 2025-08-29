class Expense {
  static async create(expenseData) {
    try {
      const {
        description,
        amount,
        category,
        paidBy,
        splitWith,
        splitType = 'equal',
        customSplits = {},
        groupCode,
        notes = null
      } = expenseData;

      console.log('💰 Expense.create called with data:', expenseData);

      if (!description || !amount || !paidBy || !groupCode) {
        throw new Error('Description, amount, paidBy, and groupCode are required');
      }

      const query = `
        INSERT INTO expenses (
          description, amount, category, paid_by, split_with,
          split_type, custom_splits, group_code, notes, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
        RETURNING *
      `;

      const values = [
        description,
        parseFloat(amount),
        category || 'other',
        paidBy,
        JSON.stringify(splitWith || []),
        splitType,
        JSON.stringify(customSplits),
        groupCode,
        notes
      ];

      const result = await global.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in Expense.create:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode) {
    try {
      const query = `
        SELECT e.*,
               u.name as paid_by_name
        FROM expenses e
        LEFT JOIN users u ON e.paid_by = u.id
        WHERE e.group_code = $1
        ORDER BY e.created_at DESC
      `;
      const result = await global.pool.query(query, [groupCode]);

      // Parse JSON fields
      return result.rows.map(expense => ({
        ...expense,
        split_with: JSON.parse(expense.split_with || '[]'),
        custom_splits: JSON.parse(expense.custom_splits || '{}')
      }));
    } catch (error) {
      console.error('Error in Expense.findByGroupCode:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = 'SELECT * FROM expenses WHERE id = $1';
      const result = await global.pool.query(query, [id]);

      if (result.rows[0]) {
        const expense = result.rows[0];
        expense.split_with = JSON.parse(expense.split_with || '[]');
        expense.custom_splits = JSON.parse(expense.custom_splits || '{}');
        return expense;
      }
      return null;
    } catch (error) {
      console.error('Error in Expense.findById:', error);
      throw error;
    }
  }

  static async updateById(id, updates) {
    try {
      const keys = Object.keys(updates);
      const values = Object.values(updates);

      if (keys.length === 0) {
        throw new Error('No updates provided');
      }

      // Handle JSON fields
      if (updates.split_with) {
        const index = keys.indexOf('split_with');
        values[index] = JSON.stringify(updates.split_with);
      }
      if (updates.custom_splits) {
        const index = keys.indexOf('custom_splits');
        values[index] = JSON.stringify(updates.custom_splits);
      }

      const setClause = keys.map((key, index) => `${key} = $${index + 1}`).join(', ');
      const query = `
        UPDATE expenses
        SET ${setClause}, updated_at = NOW()
        WHERE id = $${keys.length + 1}
        RETURNING *
      `;

      const result = await global.pool.query(query, [...values, id]);

      if (result.rows[0]) {
        const expense = result.rows[0];
        expense.split_with = JSON.parse(expense.split_with || '[]');
        expense.custom_splits = JSON.parse(expense.custom_splits || '{}');
        return expense;
      }
      return null;
    } catch (error) {
      console.error('Error in Expense.updateById:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM expenses WHERE id = $1 RETURNING *';
      const result = await global.pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Expense.deleteById:', error);
      throw error;
    }
  }

  static async getGroupBalances(groupCode) {
    try {
      const expenses = await this.findByGroupCode(groupCode);
      const balances = {};

      // Initialize balances for all users in group
      const usersQuery = 'SELECT id, name FROM users WHERE group_code = $1';
      const usersResult = await global.pool.query(usersQuery, [groupCode]);

      usersResult.rows.forEach(user => {
        balances[user.id] = {
          name: user.name,
          totalPaid: 0,
          totalOwes: 0,
          netBalance: 0
        };
      });

      // Calculate balances from expenses
      expenses.forEach(expense => {
        const amount = parseFloat(expense.amount);
        const paidBy = expense.paid_by;
        const splitWith = expense.split_with;

        if (!balances[paidBy]) return;

        // Add to total paid
        balances[paidBy].totalPaid += amount;

        // Calculate splits based on split type
        if (expense.split_type === 'equal') {
          // Always include the payer in equal splits
          const allPeople = [paidBy, ...splitWith.filter(id => id !== paidBy)];
          const splitAmount = amount / allPeople.length;

          // Everyone (including payer) owes their equal share
          allPeople.forEach(userId => {
            if (balances[userId]) {
              balances[userId].totalOwes += splitAmount;
            }
          });
        } else if (expense.split_type === 'percentage') {
          const customSplits = expense.custom_splits;

          // Calculate payer's share
          const payerPercentage = customSplits[paidBy] || 0;
          const payerAmount = (amount * payerPercentage) / 100;
          balances[paidBy].totalOwes += payerAmount;

          // Calculate others' shares
          splitWith.forEach(userId => {
            if (balances[userId] && customSplits[userId]) {
              const userPercentage = customSplits[userId];
              const userAmount = (amount * userPercentage) / 100;
              balances[userId].totalOwes += userAmount;
            }
          });
        } else if (expense.split_type === 'exact') {
          const customSplits = expense.custom_splits;

          // Calculate payer's share
          const payerAmount = parseFloat(customSplits[paidBy]) || 0;
          balances[paidBy].totalOwes += payerAmount;

          // Calculate others' shares
          splitWith.forEach(userId => {
            if (balances[userId] && customSplits[userId]) {
              const userAmount = parseFloat(customSplits[userId]) || 0;
              balances[userId].totalOwes += userAmount;
            }
          });
        } else if (expense.split_type === 'shares') {
          const customSplits = expense.custom_splits;
          let totalShares = 0;

          // Calculate total shares for validation
          Object.values(customSplits).forEach(share => {
            totalShares += parseFloat(share) || 0;
          });

          if (totalShares === 0) {
            console.warn(`Expense ${expense.id}: No shares defined for 'shares' split type. Skipping.`);
            return;
          }

          // Calculate payer's share
          const payerShare = customSplits[paidBy] || 0;
          const payerAmount = (amount * parseFloat(payerShare)) / totalShares;
          if (!isNaN(payerAmount) && balances[paidBy]) {
            balances[paidBy].totalOwes += payerAmount;
          }

          // Calculate others' shares
          splitWith.forEach(userId => {
            if (balances[userId]) {
              const userShare = customSplits[userId] || 0;
              const userAmount = (amount * parseFloat(userShare)) / totalShares;
              if (!isNaN(userAmount)) {
                balances[userId].totalOwes += userAmount;
              }
            }
          });
        }
      });

      // Calculate net balances
      Object.keys(balances).forEach(userId => {
        balances[userId].netBalance = balances[userId].totalPaid - balances[userId].totalOwes;
      });

      return balances;
    } catch (error) {
      console.error('Error in Expense.getGroupBalances:', error);
      throw error;
    }
  }
}

module.exports = Expense;