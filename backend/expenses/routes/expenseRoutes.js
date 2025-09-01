const express = require('express');
const router = express.Router();
const ExpenseController = require('../controllers/expenseController');

// Get all expenses for group
router.get('/', ExpenseController.getAllExpenses);

// Create new expense
router.post('/', ExpenseController.createExpense);

// Get expense comments
router.get('/:id/comments', ExpenseController.getExpenseComments);

// Add expense comment
router.post('/:id/comments', ExpenseController.addExpenseComment);

// Get group members
router.get('/members', ExpenseController.getGroupMembers);

// Get settlement suggestions
router.get('/settlement-suggestions', ExpenseController.getSettlementSuggestions);

// Get activities
router.get('/activities', ExpenseController.getActivities);

// Update expense
router.put('/:id', ExpenseController.updateExpense);

// Delete expense
router.delete('/:id', ExpenseController.deleteExpense);

// Settle up
router.post('/settle', ExpenseController.settleUp);

// Export data
router.get('/export', ExpenseController.exportData);

// Get balances (alias for main expenses endpoint)
router.get('/balances', ExpenseController.getAllExpenses);

// Budget endpoints
router.get('/budgets', (req, res) => {
  res.json({ budgets: [] });
});

router.post('/budgets', (req, res) => {
  res.json({ message: 'Budget created successfully' });
});

router.get('/spending/:timeRange', (req, res) => {
  res.json({ spending: {} });
});

// Test endpoint to verify routes are working
router.get('/test', (req, res) => {
  res.json({ 
    message: 'Expense routes are working!', 
    timestamp: new Date().toISOString(),
    user: req.user ? req.user.name : 'No user'
  });
});

module.exports = router;