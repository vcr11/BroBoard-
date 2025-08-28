
const express = require('express');
const Expense = require('../models/Expense');
const User = require('../models/User');
const protect = require('../middleware/auth');

const router = express.Router();

// @desc    Create a new expense
// @route   POST /api/expenses
router.post('/', protect, async (req, res) => {
  try {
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

    const expenseData = {
      description,
      amount,
      category: category || 'other',
      paidBy: userId,
      splitWith: splitWith || [],
      splitType: splitType || 'equal',
      customSplits: customSplits || {},
      groupCode: user.group_code,
      notes
    };

    const expense = await Expense.create(expenseData);

    res.status(201).json({
      success: true,
      message: 'Expense created successfully',
      expense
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
    const expenses = await Expense.findByGroupCode(user.group_code);

    res.json({
      success: true,
      expenses
    });
  } catch (error) {
    console.error('❌ Get expenses error:', error);
    res.status(500).json({
      success: false,
      error: 'Could not retrieve expenses.'
    });
  }
});

// @desc    Get group balances (who owes what)
// @route   GET /api/expenses/balances
router.get('/balances', protect, async (req, res) => {
  try {
    const user = req.user;
    const balances = await Expense.getGroupBalances(user.group_code);

    res.json({
      success: true,
      balances
    });
  } catch (error) {
    console.error('❌ Get balances error:', error);
    res.status(500).json({
      success: false,
      error: 'Could not retrieve balances.'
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

module.exports = router;
