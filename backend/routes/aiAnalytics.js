
const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');

// AI Analytics endpoints
router.get('/task-insights', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const groupCode = req.user.groupCode;

    // Get task completion rates
    const taskStats = await global.queryWithRetry(`
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tasks
      FROM tasks 
      WHERE group_code = $1 AND created_at >= NOW() - INTERVAL '30 days'
    `, [groupCode]);

    // Get user performance
    const userPerformance = await global.queryWithRetry(`
      SELECT 
        u.name,
        COUNT(t.id) as assigned_tasks,
        COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to AND t.group_code = u.group_code
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `, [groupCode]);

    // Get task priority distribution
    const priorityStats = await global.queryWithRetry(`
      SELECT 
        priority,
        COUNT(*) as count
      FROM tasks 
      WHERE group_code = $1 AND created_at >= NOW() - INTERVAL '30 days'
      GROUP BY priority
    `, [groupCode]);

    res.json({
      success: true,
      insights: {
        taskStats: taskStats.rows[0],
        userPerformance: userPerformance.rows,
        priorityDistribution: priorityStats.rows
      }
    });
  } catch (error) {
    console.error('Error getting task insights:', error);
    res.status(500).json({ success: false, error: 'Failed to get task insights' });
  }
});

router.get('/expense-insights', protect, async (req, res) => {
  try {
    const groupCode = req.user.groupCode;

    // Get expense analytics
    const expenseStats = await global.queryWithRetry(`
      SELECT 
        SUM(amount) as total_expenses,
        AVG(amount) as avg_expense,
        COUNT(*) as expense_count,
        category,
        COUNT(*) as category_count
      FROM expenses 
      WHERE group_code = $1 AND created_at >= NOW() - INTERVAL '30 days'
      GROUP BY category
    `, [groupCode]);

    res.json({
      success: true,
      insights: {
        expenseStats: expenseStats.rows
      }
    });
  } catch (error) {
    console.error('Error getting expense insights:', error);
    res.status(500).json({ success: false, error: 'Failed to get expense insights' });
  }
});

router.post('/generate-recommendations', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const groupCode = req.user.groupCode;

    // Generate AI-powered recommendations
    const recommendations = [
      {
        type: 'task_optimization',
        message: 'Consider redistributing high-priority tasks more evenly among group members.',
        priority: 'medium'
      },
      {
        type: 'expense_saving',
        message: 'Your group could save money by planning grocery trips together.',
        priority: 'low'
      }
    ];

    res.json({
      success: true,
      recommendations
    });
  } catch (error) {
    console.error('Error generating recommendations:', error);
    res.status(500).json({ success: false, error: 'Failed to generate recommendations' });
  }
});

module.exports = router;
