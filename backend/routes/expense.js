const express = require('express');
const Expense = require('../models/Expense');
const User = require('../models/User');
const protect = require('../middleware/auth');

const router = express.Router();

// @desc    Create a new expense
// @route   POST /api/expenses
router.post('/', protect, async (req, res) => {
  try {
    console.log('📝 Request body:', req.body);

    // Extract fields from request body
    const { description, amount, category, splitWith, splitType, customSplits, notes } = req.body;

    const userId = req.user._id || req.user.id;

    if (!description || !amount) {
      return res.status(400).json({
        success: false,
        error: 'Description and amount are required'
      });
    }

    // Get user's group code
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Validate amount
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be a positive number'
      });
    }

    const expenseData = {
      description: description.trim(),
      amount: numericAmount,
      category: category || 'other',
      paidBy: userId,
      splitWith: splitWith || [],
      splitType: splitType || 'equal',
      customSplits: customSplits || {},
      groupCode: user.group_code,
      notes: notes?.trim() || null
    };

    console.log('💰 Creating expense with data:', expenseData);

    const expense = await Expense.create(expenseData);

    res.status(201).json({
      success: true,
      message: 'Expense created successfully',
      data: { expense }
    });
  } catch (error) {
    console.error('❌ Create expense error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create expense',
      details: error.message
    });
  }
});

// @desc    Get all expenses for the user's group
// @route   GET /api/expenses
router.get('/', protect, async (req, res) => {
  try {
    const user = req.user;
    console.log('📊 Getting expenses for user:', user.id, 'group:', user.group_code);
    
    if (!user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not part of any group'
      });
    }
    
    const expenses = await Expense.findByGroupCode(user.group_code);
    console.log('📊 Found expenses:', expenses.length);

    res.json({
      success: true,
      data: {
        expenses
      }
    });
  } catch (error) {
    console.error('❌ Get expenses error:', error);
    res.status(500).json({
      success: false,
      error: 'Could not retrieve expenses.',
      details: error.message
    });
  }
});

// @desc    Get group balances (who owes what)
// @route   GET /api/expenses/balances
router.get('/balances', protect, async (req, res) => {
  try {
    const user = req.user;
    console.log('💰 Getting balances for user:', user.id, 'group:', user.group_code);
    
    if (!user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not part of any group'
      });
    }
    
    const balances = await Expense.getGroupBalances(user.group_code);
    console.log('💰 Calculated balances:', Object.keys(balances).length, 'users');

    res.json({
      success: true,
      data: {
        balances
      }
    });
  } catch (error) {
    console.error('❌ Get balances error:', error);
    res.status(500).json({
      success: false,
      error: 'Could not retrieve balances.',
      details: error.message
    });
  }
});

// @desc    Update an expense
// @route   PUT /api/expenses/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userId = req.user._id || req.user.id;

    // Find the expense first
    const expense = await Expense.findById(id);
    if (!expense) {
      return res.status(404).json({
        success: false,
        error: 'Expense not found'
      });
    }

    // Check if user has permission to update (only the person who paid)
    if (expense.paid_by !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this expense'
      });
    }

    const updatedExpense = await Expense.updateById(id, updates);

    res.json({
      success: true,
      message: 'Expense updated successfully',
      expense: updatedExpense
    });
  } catch (error) {
    console.error('❌ Update expense error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update expense'
    });
  }
});

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    // Find the expense first
    const expense = await Expense.findById(id);
    if (!expense) {
      return res.status(404).json({
        success: false,
        error: 'Expense not found'
      });
    }

    // Check if user has permission to delete (only the person who paid)
    if (expense.paid_by !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this expense'
      });
    }

    await Expense.deleteById(id);

    res.json({
      success: true,
      message: 'Expense deleted successfully'
    });
  } catch (error) {
    console.error('❌ Delete expense error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete expense'
    });
  }
});

// Get expense analytics
router.get('/analytics/:timeRange', protect, async (req, res) => {
  try {
    const { timeRange } = req.params;
    const userId = req.user.id;

    // Get user for group info
    const user = await User.findById(userId);
    if (!user || !user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User not found or not in a group'
      });
    }

    let dateFilter = '';
    const now = new Date();

    switch (timeRange) {
      case 'week':
        dateFilter = `AND e.created_at >= '${new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString()}'`;
        break;
      case 'month':
        dateFilter = `AND e.created_at >= '${new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString()}'`;
        break;
      case 'quarter':
        dateFilter = `AND e.created_at >= '${new Date(now - 90 * 24 * 60 * 60 * 1000).toISOString()}'`;
        break;
      case 'year':
        dateFilter = `AND e.created_at >= '${new Date(now - 365 * 24 * 60 * 60 * 1000).toISOString()}'`;
        break;
    }

    // Get analytics data
    const analyticsQuery = `
      SELECT 
        SUM(e.amount) as total_expenses,
        AVG(e.amount) as avg_expense_amount,
        e.category,
        COUNT(*) as expense_count,
        u.name as payer_name,
        u.id as payer_id
      FROM expenses e
      JOIN users u ON e.payer_id = u.id
      WHERE u.group_code = $1 ${dateFilter}
      GROUP BY e.category, u.id, u.name
    `;

    const result = await pool.query(analyticsQuery, [user.groupCode]);

    // Process results
    let totalExpenses = 0;
    const categoryBreakdown = {};
    const userSpending = {};

    result.rows.forEach(row => {
      totalExpenses += parseFloat(row.total_expenses || 0);

      if (row.category) {
        categoryBreakdown[row.category] = (categoryBreakdown[row.category] || 0) + parseFloat(row.total_expenses || 0);
      }

      if (!userSpending[row.payer_id]) {
        userSpending[row.payer_id] = {
          name: row.payer_name,
          totalSpent: 0,
          expenseCount: 0
        };
      }

      userSpending[row.payer_id].totalSpent += parseFloat(row.total_expenses || 0);
      userSpending[row.payer_id].expenseCount += parseInt(row.expense_count || 0);
    });

    const avgExpenseAmount = result.rows.length > 0 ? totalExpenses / result.rows.reduce((sum, row) => sum + parseInt(row.expense_count), 0) : 0;

    res.json({
      success: true,
      data: {
        totalExpenses,
        avgExpenseAmount,
        categoryBreakdown,
        userSpending,
        monthlyTrends: [] // Can be implemented separately
      }
    });

  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Get group balances for settlement
router.get('/balances', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user for group info
    const user = await User.findById(userId);
    if (!user || !user.groupCode) {
      return res.status(400).json({ error: 'User not in a group' });
    }

    // Calculate balances
    const balanceQuery = `
      SELECT 
        u.id,
        u.name,
        COALESCE(paid.total_paid, 0) - COALESCE(owed.total_owed, 0) as balance
      FROM users u
      LEFT JOIN (
        SELECT payer_id, SUM(amount) as total_paid
        FROM expenses e
        JOIN users u ON e.payer_id = u.id
        WHERE u.group_code = $1
        GROUP BY payer_id
      ) paid ON u.id = paid.payer_id
      LEFT JOIN (
        SELECT es.user_id, SUM(es.amount) as total_owed
        FROM expense_splits es
        JOIN expenses e ON es.expense_id = e.id
        JOIN users u ON e.payer_id = u.id
        WHERE u.group_code = $1
        GROUP BY es.user_id
      ) owed ON u.id = owed.user_id
      WHERE u.group_code = $1
    `;

    const result = await pool.query(balanceQuery, [user.groupCode]);

    const balances = {};
    result.rows.forEach(row => {
      balances[row.id] = parseFloat(row.balance || 0);
    });

    res.json({
      success: true,
      data: { balances }
    });

  } catch (error) {
    console.error('Error calculating balances:', error);
    res.status(500).json({ error: 'Failed to calculate balances' });
  }
});

module.exports = router;
// AI Expense categorization endpoint
router.post('/categorize', protect, async (req, res) => {
  try {
    const { description, amount } = req.body;
    const AIExpenseService = require('../services/aiExpenseService');

    if (!description) {
      return res.status(400).json({
        success: false,
        error: 'Description is required for categorization'
      });
    }

    const categorization = AIExpenseService.categorizeExpense(description, amount || 0);

    res.json({
      success: true,
      data: categorization
    });
  } catch (error) {
    console.error('Error in expense categorization:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to categorize expense'
    });
  }
});

// Spending pattern analysis endpoint
router.get('/analysis/:timeRange', protect, async (req, res) => {
  try {
    const { timeRange } = req.params;
    const user = req.user;
    const AIExpenseService = require('../services/aiExpenseService');

    const timeRangeMap = {
      'week': 7,
      'month': 30,
      'quarter': 90,
      'year': 365
    };

    const days = timeRangeMap[timeRange] || 30;
    const analysis = await AIExpenseService.analyzeSpendingPatterns(user.group_code, days);
    const recommendations = await AIExpenseService.generateExpenseRecommendations(user.group_code);

    res.json({
      success: true,
      data: {
        ...analysis,
        recommendations,
        timeRange,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error in spending analysis:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze spending patterns'
    });
  }
});

// Receipt processing endpoint (OCR simulation)
router.post('/process-receipt', protect, async (req, res) => {
  try {
    const { receiptText } = req.body;
    const AIExpenseService = require('../services/aiExpenseService');

    if (!receiptText) {
      return res.status(400).json({
        success: false,
        error: 'Receipt text is required'
      });
    }

    const processedData = await AIExpenseService.processReceiptData(receiptText);

    res.json({
      success: true,
      data: processedData
    });
  } catch (error) {
    console.error('Error processing receipt:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process receipt'
    });
  }
});