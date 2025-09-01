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
               u.name as paid_by_name,
               (SELECT COUNT(*) FROM expense_comments ec WHERE ec.expense_id = e.id) as comment_count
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
        custom_splits: JSON.parse(expense.custom_splits || '{}'),
        comment_count: parseInt(expense.comment_count) || 0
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
      // Get all group members
      const membersQuery = `SELECT id, name FROM users WHERE group_code = $1`;
      const membersResult = await global.pool.query(membersQuery, [groupCode]);
      const members = membersResult.rows;

      // Get all expenses for the group
      const expensesQuery = `
        SELECT e.*, u.name as paid_by_name
        FROM expenses e
        LEFT JOIN users u ON e.paid_by = u.id
        WHERE e.group_code = $1
      `;
      const expensesResult = await global.pool.query(expensesQuery, [groupCode]);
      const expenses = expensesResult.rows;

      // Calculate balances
      const balances = {};

      // Initialize balances for all members
      members.forEach(member => {
        balances[member.id] = {
          name: member.name,
          totalPaid: 0,
          totalOwes: 0,
          netBalance: 0
        };
      });

      // Calculate what each person paid and owes
      expenses.forEach(expense => {
        const paidBy = expense.paid_by;
        const amount = parseFloat(expense.amount);
        const splitWith = JSON.parse(expense.split_with || '[]');
        const splitType = expense.split_type || 'equal';
        const customSplits = JSON.parse(expense.custom_splits || '{}');

        // Add to total paid
        if (balances[paidBy]) {
          balances[paidBy].totalPaid += amount;
        }

        // Calculate who owes what
        const participants = [paidBy, ...splitWith];
        const uniqueParticipants = [...new Set(participants)];

        if (splitType === 'equal') {
          const splitAmount = amount / uniqueParticipants.length;
          uniqueParticipants.forEach(participantId => {
            if (balances[participantId]) {
              balances[participantId].totalOwes += splitAmount;
            }
          });
        } else if (splitType === 'exact') {
          Object.entries(customSplits).forEach(([participantId, owedAmount]) => {
            if (balances[participantId]) {
              balances[participantId].totalOwes += parseFloat(owedAmount || 0);
            }
          });
        } else if (splitType === 'percentage') {
          Object.entries(customSplits).forEach(([participantId, percentage]) => {
            if (balances[participantId]) {
              balances[participantId].totalOwes += (amount * parseFloat(percentage || 0)) / 100;
            }
          });
        }
      });

      // Calculate net balance (what they paid minus what they owe)
      Object.keys(balances).forEach(userId => {
        balances[userId].netBalance = balances[userId].totalPaid - balances[userId].totalOwes;
      });

      return balances;
    } catch (error) {
      console.error('Error calculating group balances:', error);
      throw error;
    }
  }
}

module.exports = Expense;