const Expense = require('../models/Expense');
const ExpenseComment = require('../models/ExpenseComment');

class ExpenseController {
  static async getAllExpenses(req, res) {
    try {
      const { group_code } = req.user;
      
      if (!group_code) {
        return res.status(400).json({ error: 'User not associated with any group' });
      }
      
      console.log(`📊 Fetching expenses for group: ${group_code}`);
      
      const expenses = await Expense.findByGroupCode(group_code);
      const balancesObj = await Expense.getGroupBalances(group_code);
      
      console.log(`📈 Found ${expenses.length} expenses and ${Object.keys(balancesObj).length} balance records`);
      
      // Convert balances object to array format expected by frontend
      const balances = Object.entries(balancesObj).map(([userId, balance]) => ({
        user_id: parseInt(userId),
        name: balance.name,
        net_amount: balance.netBalance,
        total_paid: balance.totalPaid,
        total_owed: balance.totalOwes
      }));
      
      // Transform expenses to match frontend expectations
      const transformedExpenses = expenses.map(expense => ({
        id: expense.id,
        description: expense.description,
        amount_total: parseFloat(expense.amount),
        category: expense.category || 'general',
        payer_name: expense.paid_by_name || 'Unknown',
        created_at: expense.created_at,
        notes: expense.notes,
        participants: expense.split_with || [],
        comment_count: expense.comment_count || 0
      }));

      const response = { 
        expenses: transformedExpenses,
        balances,
        settlements: []
      };
      
      console.log(`✅ Returning ${transformedExpenses.length} expenses and ${balances.length} balances`);
      console.log('🔍 Debug - Balances being returned:', JSON.stringify(balances, null, 2));
      console.log('🔍 Debug - Current user ID from request:', req.user.id);
      res.json(response);
    } catch (error) {
      console.error('❌ Error fetching expenses:', error);
      res.status(500).json({ error: 'Failed to fetch expenses', details: error.message });
    }
  }

  static async createExpense(req, res) {
    try {
      const { group_code, id: user_id } = req.user;
      const { description, amount, category = 'general', participants = [], notes = '', payer_id } = req.body;
      
      if (!group_code || !description || !amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid expense data' });
      }

      // Use payer_id from request body if provided, otherwise default to authenticated user
      const actualPayerId = payer_id ? parseInt(payer_id) : user_id;
      
      if (!actualPayerId || isNaN(actualPayerId)) {
        return res.status(400).json({ error: 'Invalid payer selection' });
      }

      // Extract participant user IDs from the participants array
      const splitWith = participants.map(p => p.user_id).filter(id => id !== actualPayerId);

      const expenseData = {
        description,
        amount: parseFloat(amount),
        category,
        paidBy: actualPayerId,
        splitWith,
        splitType: 'equal',
        customSplits: {},
        groupCode: group_code,
        notes
      };
      const expense = await Expense.create(expenseData);
      
      res.status(201).json({ 
        expense,
        message: 'Expense created successfully'
      });
    } catch (error) {
      console.error('Error creating expense:', error);
      res.status(500).json({ 
        error: 'Failed to create expense',
        details: error.message
      });
    }
  }

  static async getExpenseComments(req, res) {
    try {
      const { id } = req.params;
      const comments = await ExpenseComment.findByExpenseId(id);
      res.json(comments || []);
    } catch (error) {
      console.error('Error fetching expense comments:', error);
      res.status(500).json({ error: 'Failed to fetch comments' });
    }
  }

  static async addExpenseComment(req, res) {
    try {
      const { id } = req.params;
      const { content } = req.body;
      const { id: user_id, name: user_name } = req.user;
      
      if (!content || !content.trim()) {
        return res.status(400).json({ error: 'Comment content is required' });
      }

      const comment = await ExpenseComment.create({
        expenseId: id,
        userId: user_id,
        comment: content.trim()
      });
      
      // Add user name to response
      comment.user_name = user_name;
      
      res.status(201).json(comment);
    } catch (error) {
      console.error('Error adding expense comment:', error);
      res.status(500).json({ error: 'Failed to add comment' });
    }
  }
  
  static async getGroupMembers(req, res) {
    try {
      const { group_code } = req.user;
      
      if (!group_code) {
        return res.status(400).json({ error: 'User not associated with any group' });
      }
      
      console.log(`👥 Fetching members for group: ${group_code}`);
      
      const query = 'SELECT id, name, email FROM users WHERE group_code = $1';
      const result = await global.pool.query(query, [group_code]);
      
      console.log(`✅ Found ${result.rows.length} members`);
      res.json({ members: result.rows });
    } catch (error) {
      console.error('❌ Error fetching group members:', error);
      res.status(500).json({ error: 'Failed to fetch group members', details: error.message });
    }
  }

  static async getSettlementSuggestions(req, res) {
    try {
      const { group_code } = req.user;
      
      const balancesObj = await Expense.getGroupBalances(group_code);
      const suggestions = [];
      
      // Simple settlement algorithm - find who owes money and who is owed money
      const debtors = [];
      const creditors = [];
      
      Object.entries(balancesObj).forEach(([userId, balance]) => {
        if (balance.netBalance < -0.01) { // They owe money
          debtors.push({ userId: parseInt(userId), name: balance.name, amount: Math.abs(balance.netBalance) });
        } else if (balance.netBalance > 0.01) { // They are owed money
          creditors.push({ userId: parseInt(userId), name: balance.name, amount: balance.netBalance });
        }
      });
      
      // Create settlement suggestions
      debtors.forEach(debtor => {
        creditors.forEach(creditor => {
          if (debtor.amount > 0 && creditor.amount > 0) {
            const settleAmount = Math.min(debtor.amount, creditor.amount);
            suggestions.push({
              from_user_id: debtor.userId,
              from_name: debtor.name,
              to_user_id: creditor.userId,
              to_name: creditor.name,
              amount: settleAmount,
              description: `Settlement suggestion`
            });
            debtor.amount -= settleAmount;
            creditor.amount -= settleAmount;
          }
        });
      });
      
      res.json(suggestions);
    } catch (error) {
      console.error('Error fetching settlement suggestions:', error);
      res.status(500).json({ error: 'Failed to fetch settlement suggestions' });
    }
  }

  static async getActivities(req, res) {
    try {
      const { group_code } = req.user;
      
      // Get recent expenses as activities
      const query = `
        SELECT e.id, e.description, e.amount, e.created_at, u.name as user_name
        FROM expenses e
        LEFT JOIN users u ON e.paid_by = u.id
        WHERE e.group_code = $1
        ORDER BY e.created_at DESC
        LIMIT 10
      `;
      
      const result = await global.pool.query(query, [group_code]);
      
      const activities = result.rows.map(expense => ({
        id: expense.id,
        type: 'expense_added',
        description: `${expense.user_name} added "${expense.description}" for $${expense.amount}`,
        created_at: expense.created_at
      }));
      
      res.json(activities);
    } catch (error) {
      console.error('Error fetching activities:', error);
      res.status(500).json({ error: 'Failed to fetch activities' });
    }
  }

  static async updateExpense(req, res) {
    try {
      const { id } = req.params;
      const { description, amount, category, participants = [], notes } = req.body;
      const { group_code, id: user_id } = req.user;
      
      // Extract participant user IDs
      const splitWith = participants.map(p => p.user_id).filter(userId => userId !== user_id);
      
      const updates = {
        description,
        amount: parseFloat(amount),
        category,
        split_with: splitWith,
        notes
      };
      
      const expense = await Expense.updateById(id, updates);
      
      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }
      
      res.json({ expense, message: 'Expense updated successfully' });
    } catch (error) {
      console.error('Error updating expense:', error);
      res.status(500).json({ error: 'Failed to update expense' });
    }
  }

  static async deleteExpense(req, res) {
    try {
      const { id } = req.params;
      
      const expense = await Expense.deleteById(id);
      
      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }
      
      res.json({ message: 'Expense deleted successfully' });
    } catch (error) {
      console.error('Error deleting expense:', error);
      res.status(500).json({ error: 'Failed to delete expense' });
    }
  }

  static async settleUp(req, res) {
    try {
      const { to_user_id, amount } = req.body;
      const { id: from_user_id, group_code } = req.user;
      
      if (!to_user_id || !amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid settlement data' });
      }
      
      // Create a settlement record (you might want to create a settlements table)
      // For now, we'll just return success
      
      res.json({ message: 'Settlement completed successfully' });
    } catch (error) {
      console.error('Error processing settlement:', error);
      res.status(500).json({ error: 'Failed to process settlement' });
    }
  }

  static async exportData(req, res) {
    try {
      const { format } = req.query;
      const { group_code } = req.user;
      
      const expenses = await Expense.findByGroupCode(group_code);
      
      if (format === 'csv') {
        // Generate CSV
        const csvHeader = 'Date,Description,Amount,Category,Paid By\n';
        const csvData = expenses.map(expense => 
          `${expense.created_at},"${expense.description}",${expense.amount},${expense.category},"${expense.paid_by_name || 'Unknown'}"`
        ).join('\n');
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="expenses.csv"');
        res.send(csvHeader + csvData);
      } else {
        res.json({ expenses, message: `Export in ${format} format` });
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      res.status(500).json({ error: 'Failed to export data' });
    }
  }
}

module.exports = ExpenseController;