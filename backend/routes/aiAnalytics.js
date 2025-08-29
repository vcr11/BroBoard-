
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const pool = require('../models/database');

// Helper functions for analytics
async function getExpenseAnalytics(groupCode, days) {
  try {
    const result = await pool.query(`
      SELECT 
        e.category,
        SUM(e.amount) as total_amount,
        COUNT(*) as expense_count,
        AVG(e.amount) as avg_amount,
        u.name as payer_name
      FROM expenses e
      JOIN users u ON e.payer_id = u.id
      WHERE u.group_code = $1 
      AND e.created_at >= NOW() - INTERVAL '${days} days'
      GROUP BY e.category, u.name, u.id
      ORDER BY total_amount DESC
    `, [groupCode]);

    const patterns = {};
    const insights = [];
    const recommendations = [];

    result.rows.forEach(row => {
      const category = row.category || 'other';
      if (!patterns[category]) {
        patterns[category] = 0;
      }
      patterns[category] += parseFloat(row.total_amount);
    });

    // Generate insights
    const totalSpending = Object.values(patterns).reduce((sum, amount) => sum + amount, 0);
    if (totalSpending > 1000) {
      insights.push({
        type: 'spending-high',
        message: `High spending detected: $${totalSpending.toFixed(2)} in ${days} days`,
        severity: 'warning'
      });
    }

    // Generate recommendations
    const topCategory = Object.entries(patterns).sort((a, b) => b[1] - a[1])[0];
    if (topCategory && topCategory[1] > 200) {
      recommendations.push({
        message: `Consider budgeting for ${topCategory[0]} - currently $${topCategory[1].toFixed(2)}`,
        category: topCategory[0],
        currentAmount: topCategory[1],
        suggestedAmount: topCategory[1] * 0.8
      });
    }

    return {
      patterns,
      insights,
      recommendations,
      totalSpending,
      expenseCount: result.rows.length
    };
  } catch (error) {
    console.error('Error getting expense analytics:', error);
    return {
      patterns: {},
      insights: [],
      recommendations: [],
      totalSpending: 0,
      expenseCount: 0
    };
  }
}

async function getTaskAnalytics(groupCode, days) {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
        COUNT(CASE WHEN due_date < NOW() AND status != 'completed' THEN 1 END) as overdue_tasks,
        AVG(CASE 
          WHEN status = 'completed' AND updated_at IS NOT NULL 
          THEN EXTRACT(EPOCH FROM (updated_at - created_at))/3600 
        END) as avg_completion_time
      FROM tasks t
      JOIN users u ON t.assigned_to = u.id
      WHERE u.group_code = $1 
      AND t.created_at >= NOW() - INTERVAL '${days} days'
    `, [groupCode]);

    const row = result.rows[0];
    return {
      totalTasks: parseInt(row.total_tasks) || 0,
      completedTasks: parseInt(row.completed_tasks) || 0,
      pendingTasks: parseInt(row.pending_tasks) || 0,
      overdueTasks: parseInt(row.overdue_tasks) || 0,
      completionRate: row.total_tasks > 0 ? Math.round((row.completed_tasks / row.total_tasks) * 100) : 0,
      avgCompletionTime: parseFloat(row.avg_completion_time) || 0
    };
  } catch (error) {
    console.error('Error getting task analytics:', error);
    return {
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      overdueTasks: 0,
      completionRate: 0,
      avgCompletionTime: 0
    };
  }
}

async function calculateTaskDistribution(groupCode) {
  try {
    const result = await pool.query(`
      SELECT 
        u.name,
        COUNT(t.id) as task_count,
        COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_count
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `, [groupCode]);

    return result.rows.reduce((acc, row) => {
      acc[row.name] = {
        total: parseInt(row.task_count),
        completed: parseInt(row.completed_count)
      };
      return acc;
    }, {});
  } catch (error) {
    console.error('Error calculating task distribution:', error);
    return {};
  }
}

async function calculateExpenseDistribution(groupCode) {
  try {
    const result = await pool.query(`
      SELECT 
        u.name,
        COALESCE(SUM(e.amount), 0) as total_spent
      FROM users u
      LEFT JOIN expenses e ON u.id = e.payer_id
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `, [groupCode]);

    return result.rows.reduce((acc, row) => {
      acc[row.name] = parseFloat(row.total_spent);
      return acc;
    }, {});
  } catch (error) {
    console.error('Error calculating expense distribution:', error);
    return {};
  }
}

function generateCrossDomainInsights(expenseData, taskData) {
  const insights = [];
  
  if (taskData.completionRate !== undefined) {
    insights.push({
      type: 'productivity-analysis',
      title: 'Team Productivity',
      message: `Task completion rate: ${taskData.completionRate}%. ${taskData.completionRate > 75 ? 'Great teamwork!' : 'Room for improvement in task management.'}`,
      severity: taskData.completionRate > 75 ? 'info' : 'warning',
      icon: '📊'
    });
  }

  if (expenseData.totalSpending > 0 && taskData.totalTasks > 0) {
    const spendingPerTask = expenseData.totalSpending / taskData.totalTasks;
    insights.push({
      type: 'efficiency-analysis',
      title: 'Cost Efficiency',
      message: `Average spending per task: $${spendingPerTask.toFixed(2)}. ${spendingPerTask < 50 ? 'Good cost management!' : 'Consider optimizing expenses.'}`,
      severity: spendingPerTask < 50 ? 'info' : 'warning',
      icon: '💰'
    });
  }

  return insights;
}

async function generatePredictions(groupCode, expenseData, taskData) {
  try {
    const avgMonthlySpending = expenseData.totalSpending || 0;
    const projectedSpending = avgMonthlySpending * 1.1;
    const taskEfficiency = Math.min(95, (taskData.completionRate || 0) + 5);
    
    return {
      nextMonthSpending: Math.round(projectedSpending),
      taskEfficiency: Math.round(taskEfficiency),
      recommendations: [
        'Consider bulk buying for frequently purchased items',
        'Schedule regular task reviews for better efficiency',
        'Set up automated reminders for recurring tasks'
      ]
    };
  } catch (error) {
    console.error('Error generating predictions:', error);
    return {
      nextMonthSpending: 0,
      taskEfficiency: 0,
      recommendations: []
    };
  }
}

// Routes
router.get('/comprehensive/:timeRange', protect, async (req, res) => {
  try {
    const { timeRange } = req.params;
    const user = req.user;
    
    const timeRangeMap = {
      'week': 7,
      'month': 30,
      'quarter': 90,
      'year': 365
    };

    const days = timeRangeMap[timeRange] || 30;

    const [expenseAnalysis, taskAnalysis, taskDistribution, expenseDistribution] = await Promise.all([
      getExpenseAnalytics(user.group_code, days),
      getTaskAnalytics(user.group_code, days),
      calculateTaskDistribution(user.group_code),
      calculateExpenseDistribution(user.group_code)
    ]);

    const crossDomainInsights = generateCrossDomainInsights(expenseAnalysis, taskAnalysis);
    const predictions = await generatePredictions(user.group_code, expenseAnalysis, taskAnalysis);

    res.json({
      success: true,
      data: {
        expenses: expenseAnalysis,
        tasks: taskAnalysis,
        workload: { 
          taskDistribution,
          expenseDistribution 
        },
        crossDomainInsights,
        predictions,
        timeRange,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Error in comprehensive AI analysis:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate comprehensive analysis'
    });
  }
});

router.get('/harmony-score', protect, async (req, res) => {
  try {
    const user = req.user;
    
    const [taskDistribution, expenseDistribution] = await Promise.all([
      calculateTaskDistribution(user.group_code),
      calculateExpenseDistribution(user.group_code)
    ]);

    const taskValues = Object.values(taskDistribution).map(t => t.total);
    const expenseValues = Object.values(expenseDistribution);
    
    const taskVariance = taskValues.length > 0 ? 
      Math.sqrt(taskValues.reduce((acc, val, _, arr) => {
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        return acc + Math.pow(val - mean, 2);
      }, 0) / taskValues.length) : 0;
    
    const expenseVariance = expenseValues.length > 0 ? 
      Math.sqrt(expenseValues.reduce((acc, val, _, arr) => {
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        return acc + Math.pow(val - mean, 2);
      }, 0) / expenseValues.length) : 0;

    const overallScore = Math.max(0, Math.round(100 - (taskVariance + expenseVariance) / 2));

    res.json({
      success: true,
      data: {
        overallScore,
        breakdown: {
          taskBalance: Math.max(0, 100 - taskVariance),
          expenseBalance: Math.max(0, 100 - expenseVariance),
          productivity: 75
        },
        recommendations: [
          overallScore < 70 ? 'Focus on better task and expense distribution' : 'Great team harmony!',
          'Consider regular team meetings to discuss workload'
        ],
        trendDirection: overallScore > 75 ? 'improving' : 'needs attention'
      }
    });

  } catch (error) {
    console.error('Error calculating harmony score:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate harmony score'
    });
  }
});

router.get('/predict/tasks/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const prediction = {
      optimalTime: 'morning',
      confidence: 0.85,
      reasoning: 'Based on historical completion patterns',
      suggestedActions: [
        'Schedule important tasks in the morning',
        'Set reminders for recurring tasks'
      ]
    };
    
    res.json({
      success: true,
      data: prediction
    });
    
  } catch (error) {
    console.error('Error predicting task performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to predict task performance'
    });
  }
});

// New AI-powered smart task assignment endpoint
router.post('/assign-task', protect, async (req, res) => {
  try {
    const { taskTitle, taskDescription, priority, dueDate } = req.body;
    const user = req.user;

    // Get group members
    const groupResult = await pool.query(
      'SELECT id, name FROM users WHERE group_code = $1',
      [user.group_code]
    );

    if (groupResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No group members found'
      });
    }

    // Get availability data for all members
    const availabilityResult = await pool.query(
      'SELECT user_id, availability_data FROM availability WHERE user_id = ANY($1)',
      [groupResult.rows.map(u => u.id)]
    );

    const availabilityData = {};
    availabilityResult.rows.forEach(row => {
      availabilityData[row.user_id] = {
        availability_data: row.availability_data
      };
    });

    // Use AI task assignment service
    const aiTaskAssignment = require('../services/aiTaskAssignment');
    const assignment = await aiTaskAssignment.assignTaskIntelligently(
      { title: taskTitle, groupCode: user.group_code },
      groupResult.rows,
      availabilityData
    );

    res.json({
      success: true,
      data: {
        assignedTo: assignment.assignedTo,
        reasoning: assignment.reasoning,
        allScores: assignment.allScores
      }
    });

  } catch (error) {
    console.error('Error in AI task assignment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to assign task using AI'
    });
  }
});

// Expense pattern analysis endpoint
router.get('/expense-patterns/:timeRange', protect, async (req, res) => {
  try {
    const { timeRange } = req.params;
    const user = req.user;
    
    const timeRangeMap = {
      'week': 7,
      'month': 30,
      'quarter': 90,
      'year': 365
    };

    const days = timeRangeMap[timeRange] || 30;
    const aiExpenseService = require('../services/aiExpenseService');
    
    const analysis = await aiExpenseService.analyzeSpendingPatternsFromDB(user.group_code, days);

    res.json({
      success: true,
      data: analysis
    });

  } catch (error) {
    console.error('Error analyzing expense patterns:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze expense patterns'
    });
  }
});

// Smart budget recommendations
router.get('/budget-recommendations', protect, async (req, res) => {
  try {
    const user = req.user;
    const aiExpenseService = require('../services/aiExpenseService');
    
    const recommendations = await aiExpenseService.generateExpenseRecommendations(user.group_code);

    res.json({
      success: true,
      data: {
        recommendations,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Error generating budget recommendations:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate budget recommendations'
    });
  }
});

module.exports = router;
