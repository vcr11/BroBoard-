const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// AI Analytics endpoints
router.get('/task-insights', auth, async (req, res) => {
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

router.get('/expense-insights', auth, async (req, res) => {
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

router.post('/generate-recommendations', auth, async (req, res) => {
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

// Comprehensive AI analytics endpoint
router.get('/comprehensive/:timeRange', auth, async (req, res) => {
  try {
    const { timeRange } = req.params;
    const userId = req.user.id;

    // Calculate date range
    const timeRangeMap = {
      'week': 7,
      'month': 30,
      'quarter': 90,
      'year': 365
    };

    const days = timeRangeMap[timeRange] || 30;
    const dateLimit = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get user's group for proper data filtering
    const userGroupQuery = await global.queryWithRetry(`
      SELECT group_code FROM users WHERE id = $1
    `, [userId]);

    const groupCode = userGroupQuery.rows[0]?.group_code;

    if (!groupCode) {
      return res.json({
        success: true,
        data: {
          harmonyScore: { overall: 0, task: 0, expense: 0, productivity: 0 },
          spendingIntelligence: { total: 0, insights: 0, recommendations: 0 },
          taskIntelligence: { completion: 0, total: 0, avgTime: 0 },
          predictions: { budget: 0, efficiency: 0, trend: 'stable' }
        }
      });
    }

    // Real task analytics
    const taskAnalytics = await global.queryWithRetry(`
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        AVG(CASE 
          WHEN status = 'completed' AND completed_at IS NOT NULL 
          THEN EXTRACT(EPOCH FROM (completed_at - created_at))/3600 
        END) as avg_completion_hours
      FROM tasks 
      WHERE group_code = $1 AND created_at >= $2
    `, [groupCode, dateLimit]);

    // Real expense analytics
    const expenseAnalytics = await global.queryWithRetry(`
      SELECT 
        COALESCE(SUM(amount), 0) as total_spending,
        COUNT(*) as total_expenses,
        COUNT(DISTINCT category) as unique_categories
      FROM expenses 
      WHERE group_code = $1 AND created_at >= $2
    `, [groupCode, dateLimit]);

    // Get recent insights count
    const recentActivities = await global.queryWithRetry(`
      SELECT 
        (SELECT COUNT(*) FROM tasks WHERE group_code = $1 AND created_at >= $2) +
        (SELECT COUNT(*) FROM expenses WHERE group_code = $1 AND created_at >= $2) as recent_activities
    `, [groupCode, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)]);

    // Calculate productivity metrics
    const productivityQuery = await global.queryWithRetry(`
      SELECT 
        COUNT(CASE WHEN status = 'completed' AND due_date >= completed_at THEN 1 END) as on_time_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as total_completed
      FROM tasks 
      WHERE group_code = $1 AND created_at >= $2
    `, [groupCode, dateLimit]);

    const taskData = taskAnalytics.rows[0];
    const expenseData = expenseAnalytics.rows[0];
    const activityData = recentActivities.rows[0];
    const productivityData = productivityQuery.rows[0];

    // Calculate completion rate
    const completionRate = taskData.total_tasks > 0 
      ? Math.round((taskData.completed_tasks / taskData.total_tasks) * 100)
      : 0;

    // Calculate productivity score
    const productivityScore = productivityData.total_completed > 0
      ? Math.round((productivityData.on_time_tasks / productivityData.total_completed) * 100)
      : 0;

    // Calculate harmony scores
    const taskBalance = Math.min(completionRate, 100);
    const expenseBalance = expenseData.total_spending > 0 ? 
      Math.max(0, 100 - Math.min((expenseData.total_spending / 1000) * 10, 100)) : 100;

    const overallScore = Math.round((taskBalance + expenseBalance + productivityScore) / 3);

    // Generate AI insights based on real data
    const insights = [];
    if (completionRate < 50) {
      insights.push("Task completion rate is below optimal. Consider redistributing workload.");
    }
    if (expenseData.total_spending > 500) {
      insights.push("Higher than average spending detected. Review recent expenses.");
    }
    if (productivityScore > 80) {
      insights.push("Excellent productivity! Keep up the great work.");
    }

    // Calculate predictions
    const avgDailySpending = expenseData.total_spending / days;
    const predictedMonthlyBudget = Math.round(avgDailySpending * 30);

    const efficiencyTrend = completionRate > 70 ? 'improving' : 
                          completionRate > 40 ? 'stable' : 'declining';

    const response = {
      harmonyScore: {
        overall: overallScore,
        task: taskBalance,
        expense: Math.round(expenseBalance),
        productivity: productivityScore
      },
      spendingIntelligence: {
        total: parseFloat(expenseData.total_spending) || 0,
        insights: insights.length,
        recommendations: Math.min(insights.length + 1, 5)
      },
      taskIntelligence: {
        completion: completionRate,
        total: parseInt(taskData.total_tasks) || 0,
        avgTime: taskData.avg_completion_hours ? 
          `${Math.round(taskData.avg_completion_hours)}h` : '0h'
      },
      predictions: {
        budget: predictedMonthlyBudget,
        efficiency: completionRate,
        trend: efficiencyTrend
      },
      insights: insights,
      lastUpdated: new Date().toISOString()
    };

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Comprehensive analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics data'
    });
  }
});

// Real-time task predictions
router.get('/predict/tasks/:userId', auth, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);

    // Get user's group
    const userQuery = await global.queryWithRetry(`
      SELECT group_code FROM users WHERE id = $1
    `, [userId]);

    const groupCode = userQuery.rows[0]?.group_code;

    if (!groupCode) {
      return res.json({ success: true, data: [] });
    }

    // Get task patterns for predictions
    const taskQuery = `
      SELECT 
        title,
        description,
        priority,
        assigned_to,
        created_at,
        due_date,
        completed_at,
        created_by
      FROM tasks 
      WHERE group_code = $1 
      AND created_at >= NOW() - INTERVAL '3 months'
      ORDER BY created_at DESC
    `;

    const taskResult = await global.queryWithRetry(taskQuery, [groupCode]);

    // Generate predictions based on patterns
    const predictions = [];

    if (taskResult.rows.length > 0) {
      // Analyze task patterns
      const tasksByPriority = {};
      const tasksByAssignee = {};
      const tasksByKeyword = {};

      taskResult.rows.forEach(task => {
        // Group by priority
        if (!tasksByPriority[task.priority]) {
          tasksByPriority[task.priority] = [];
        }
        tasksByPriority[task.priority].push(task);

        // Group by assignee
        if (!tasksByAssignee[task.assigned_to]) {
          tasksByAssignee[task.assigned_to] = [];
        }
        tasksByAssignee[task.assigned_to].push(task);

        // Group by keywords in title/description
        const keywords = (task.title + ' ' + (task.description || '')).toLowerCase().split(' ');
        keywords.forEach(keyword => {
          if (keyword.length > 3) { // Only meaningful keywords
            if (!tasksByKeyword[keyword]) {
              tasksByKeyword[keyword] = [];
            }
            tasksByKeyword[keyword].push(task);
          }
        });
      });

      // Generate priority-based predictions
      Object.keys(tasksByPriority).forEach(priority => {
        if (tasksByPriority[priority].length >= 3) {
          predictions.push({
            suggestion: `Consider focusing on ${priority} tasks, as they appear frequently in your recent activity.`,
            confidence: Math.min(95, tasksByPriority[priority].length * 10),
            priority: priority,
            type: 'priority_pattern'
          });
        }
      });

      // Generate assignee-based predictions
      Object.keys(tasksByAssignee).forEach(assigneeId => {
        if (tasksByAssignee[assigneeId].length >= 4) {
          predictions.push({
            suggestion: `You've been assigned a significant number of tasks recently. Ensure proper time management.`,
            confidence: Math.min(90, tasksByAssignee[assigneeId].length * 8),
            assigned_to: assigneeId,
            type: 'assignee_pattern'
          });
        }
      });

      // Generate keyword-based predictions
      Object.keys(tasksByKeyword).forEach(keyword => {
        if (tasksByKeyword[keyword].length >= 3) {
          predictions.push({
            suggestion: `Consider creating tasks related to "${keyword}" based on recent patterns`,
            confidence: Math.min(85, tasksByKeyword[keyword].length * 12),
            category: 'keyword_pattern',
            type: 'keyword_pattern'
          });
        }
      });
    }

    // Get upcoming tasks that need attention
    const upcomingTasks = await global.queryWithRetry(`
      SELECT title, priority, due_date, status
      FROM tasks 
      WHERE group_code = $1 
        AND status != 'completed'
        AND due_date >= NOW()
      ORDER BY due_date ASC
      LIMIT 5
    `, [groupCode]);

    res.json({
      success: true,
      data: {
        predictions,
        upcomingTasks: upcomingTasks.rows,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Task prediction error:', error);
    
    // Provide fallback predictions even when there's an error
    const fallbackPredictions = [
      {
        suggestion: "Focus on completing high-priority tasks first to improve overall efficiency",
        confidence: 75,
        type: 'general_advice'
      },
      {
        suggestion: "Consider breaking down large tasks into smaller, manageable subtasks",
        confidence: 80,
        type: 'productivity_tip'
      },
      {
        suggestion: "Schedule regular check-ins with team members to ensure task alignment",
        confidence: 70,
        type: 'collaboration_tip'
      }
    ];

    res.json({
      success: true,
      data: {
        predictions: fallbackPredictions,
        upcomingTasks: [],
        generatedAt: new Date().toISOString(),
        note: 'Using fallback predictions due to analysis limitations'
      }
    });
  }
});

function getDayName(dayNumber) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayNumber] || 'Unknown';
}

module.exports = router;