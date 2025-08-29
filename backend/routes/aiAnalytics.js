
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const pool = require('../models/database');
const AITaskAssignmentService = require('../services/aiTaskAssignment');
const AIExpenseService = require('../services/aiExpenseService');

// Helper functions
async function getTaskAnalytics(groupCode, days) {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN completed = true THEN 1 END) as completed_tasks,
        AVG(CASE 
          WHEN completed = true AND completed_at IS NOT NULL 
          THEN EXTRACT(EPOCH FROM (completed_at - created_at))/3600 
        END) as avg_completion_time,
        array_agg(DISTINCT category) as categories
      FROM tasks t
      JOIN users u ON t.assigned_to = u.id
      WHERE u.group_code = $1 
      AND t.created_at >= NOW() - INTERVAL '${days} days'
    `, [groupCode]);

    const row = result.rows[0];
    return {
      totalTasks: parseInt(row.total_tasks) || 0,
      completedTasks: parseInt(row.completed_tasks) || 0,
      completionRate: row.total_tasks > 0 ? Math.round((row.completed_tasks / row.total_tasks) * 100) : 0,
      avgCompletionTime: parseFloat(row.avg_completion_time) || 0,
      categories: row.categories || []
    };
  } catch (error) {
    console.error('Error getting task analytics:', error);
    return {};
  }
}

function generateCrossDomainInsights(expenseData, taskData, workloadData) {
  const insights = [];
  
  // Productivity vs spending correlation
  if (taskData.completionRate && expenseData.patterns) {
    insights.push({
      type: 'productivity-cost',
      title: 'Productivity Analysis',
      message: `Task completion rate: ${taskData.completionRate}%. ${taskData.completionRate > 75 ? 'Great teamwork!' : 'Room for improvement.'}`,
      severity: taskData.completionRate > 75 ? 'info' : 'warning'
    });
  }

  return insights;
}

async function generatePredictions(groupCode, expenseData, taskData) {
  // Simple prediction logic
  const predictions = {
    nextMonthSpending: expenseData.patterns ? Object.values(expenseData.patterns.byCategory || {}).reduce((a, b) => a + b, 0) * 1.1 : 0,
    taskEfficiency: Math.min(95, (taskData.completionRate || 0) + 10),
    recommendations: [
      'Consider bulk buying for frequently purchased items',
      'Schedule regular cleaning tasks for better efficiency'
    ]
  };

  return predictions;
}

async function calculateTaskDistribution(groupCode) {
  try {
    const result = await pool.query(`
      SELECT 
        u.name,
        COUNT(t.id) as task_count
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `, [groupCode]);

    return result.rows.reduce((acc, row) => {
      acc[row.name] = parseInt(row.task_count);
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

async function calculateCompletionRates(groupCode) {
  try {
    const result = await pool.query(`
      SELECT 
        u.name,
        COUNT(t.id) as total_tasks,
        COUNT(CASE WHEN t.completed = true THEN 1 END) as completed_tasks
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `, [groupCode]);

    return result.rows.reduce((acc, row) => {
      const total = parseInt(row.total_tasks);
      const completed = parseInt(row.completed_tasks);
      acc[row.name] = total > 0 ? (completed / total) * 100 : 0;
      return acc;
    }, {});
  } catch (error) {
    console.error('Error calculating completion rates:', error);
    return {};
  }
}

function calculateHarmonyScore(taskDist, expenseDist, completionRates) {
  // Simple harmony calculation
  const taskValues = Object.values(taskDist);
  const expenseValues = Object.values(expenseDist);
  const completionValues = Object.values(completionRates);

  const taskVariance = calculateVariance(taskValues);
  const expenseVariance = calculateVariance(expenseValues);
  const avgCompletion = completionValues.reduce((a, b) => a + b, 0) / completionValues.length || 0;

  const overall = Math.max(0, 100 - (taskVariance + expenseVariance) + avgCompletion) / 3;

  return {
    overall: Math.round(overall),
    breakdown: {
      taskBalance: Math.max(0, 100 - taskVariance),
      expenseBalance: Math.max(0, 100 - expenseVariance),
      productivity: avgCompletion
    },
    recommendations: [
      overall < 70 ? 'Focus on better task distribution' : 'Great team harmony!',
      avgCompletion < 75 ? 'Work on task completion rates' : 'Excellent productivity!'
    ],
    trend: overall > 75 ? 'improving' : 'needs attention'
  };
}

function calculateVariance(values) {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

// Comprehensive AI analysis endpoint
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

    // Get comprehensive analysis
    const [expenseAnalysis, taskAnalysis, groupWorkload] = await Promise.all([
      AIExpenseService.analyzeSpendingPatterns(user.group_code, days),
      getTaskAnalytics(user.group_code, days),
      AITaskAssignmentService.calculateWorkloadBalance(user.group_code)
    ]);

    // Generate cross-domain insights
    const crossDomainInsights = generateCrossDomainInsights(
      expenseAnalysis, 
      taskAnalysis, 
      groupWorkload
    );

    // Generate future predictions
    const predictions = await generatePredictions(
      user.group_code, 
      expenseAnalysis, 
      taskAnalysis
    );

    res.json({
      success: true,
      data: {
        expenses: expenseAnalysis,
        tasks: taskAnalysis,
        workload: groupWorkload,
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

// Task performance prediction
router.get('/predict/tasks/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const prediction = await AITaskAssignmentService.predictOptimalTiming(userId, 'general');
    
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

// Household harmony score
router.get('/harmony-score', protect, async (req, res) => {
  try {
    const user = req.user;
    
    // Calculate harmony metrics
    const [taskDistribution, expenseDistribution, completionRates] = await Promise.all([
      calculateTaskDistribution(user.group_code),
      calculateExpenseDistribution(user.group_code),
      calculateCompletionRates(user.group_code)
    ]);

    const harmonyScore = calculateHarmonyScore(
      taskDistribution,
      expenseDistribution,
      completionRates
    );

    res.json({
      success: true,
      data: {
        overallScore: harmonyScore.overall,
        breakdown: harmonyScore.breakdown,
        recommendations: harmonyScore.recommendations,
        trendDirection: harmonyScore.trend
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

// Helper functions
async function getTaskAnalytics(groupCode, days) {
  try {
    const query = `
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tasks,
        COUNT(CASE WHEN due_date < NOW() AND status != 'completed' THEN 1 END) as overdue_tasks,
        AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/3600) as avg_completion_hours
      FROM tasks t
      JOIN users u ON t.assigned_to = u.id
      WHERE u.group_code = $1 
      AND t.created_at >= NOW() - INTERVAL '${days} days'
    `;
    
    const result = await global.pool.query(query, [groupCode]);
    const data = result.rows[0];
    
    return {
      totalTasks: parseInt(data.total_tasks || 0),
      completedTasks: parseInt(data.completed_tasks || 0),
      pendingTasks: parseInt(data.pending_tasks || 0),
      inProgressTasks: parseInt(data.in_progress_tasks || 0),
      overdueTasks: parseInt(data.overdue_tasks || 0),
      completionRate: data.total_tasks > 0 ? (data.completed_tasks / data.total_tasks) * 100 : 0,
      avgCompletionTime: parseFloat(data.avg_completion_hours || 0)
    };
  } catch (error) {
    console.error('Error getting task analytics:', error);
    return {};
  }
}

function generateCrossDomainInsights(expenseData, taskData, workload) {
  const insights = [];
  
  // Efficiency insights
  if (taskData.completionRate && expenseData.patterns) {
    const totalSpending = Object.values(expenseData.patterns.byCategory || {})
      .reduce((sum, amount) => sum + amount, 0);
    
    if (totalSpending > 0 && taskData.completedTasks > 0) {
      const costPerTask = totalSpending / taskData.completedTasks;
      
      insights.push({
        type: 'efficiency',
        title: 'Cost-Task Efficiency',
        message: `Your household spends $${costPerTask.toFixed(2)} per completed task. ${
          costPerTask < 25 ? 'Excellent efficiency!' : 
          costPerTask < 50 ? 'Good efficiency, room for improvement.' :
          'Consider optimizing both spending and task completion.'
        }`,
        severity: costPerTask > 50 ? 'warning' : 'info',
        score: Math.max(0, 100 - (costPerTask * 2))
      });
    }
  }

  // Workload balance insights
  if (workload && workload.length > 1) {
    const workloadScores = workload.map(w => w.workloadScore);
    const maxWorkload = Math.max(...workloadScores);
    const minWorkload = Math.min(...workloadScores);
    const imbalance = maxWorkload - minWorkload;
    
    if (imbalance > 3) {
      insights.push({
        type: 'balance',
        title: 'Workload Distribution',
        message: `Significant workload imbalance detected. ${workload.find(w => w.workloadScore === maxWorkload)?.name} has ${imbalance.toFixed(1)} more tasks than others.`,
        severity: 'warning',
        score: Math.max(0, 100 - (imbalance * 10))
      });
    }
  }

  return insights;
}

async function generatePredictions(groupCode, expenseData, taskData) {
  try {
    const predictions = {};
    
    // Spending prediction
    if (expenseData.patterns && expenseData.patterns.byCategory) {
      const totalSpending = Object.values(expenseData.patterns.byCategory)
        .reduce((sum, amount) => sum + amount, 0);
      
      // Simple trend-based prediction (could be enhanced with ML)
      predictions.nextMonthSpending = totalSpending * 1.05; // 5% increase assumption
      predictions.spendingTrend = 'increasing';
    }
    
    // Task completion prediction
    if (taskData.completionRate) {
      predictions.nextMonthTaskCompletion = Math.min(100, taskData.completionRate * 1.1);
      predictions.taskTrend = taskData.completionRate > 75 ? 'improving' : 'needs_attention';
    }
    
    return predictions;
  } catch (error) {
    console.error('Error generating predictions:', error);
    return {};
  }
}

async function calculateTaskDistribution(groupCode) {
  try {
    const query = `
      SELECT 
        u.name,
        COUNT(t.id) as task_count
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `;
    
    const result = await global.pool.query(query, [groupCode]);
    return result.rows;
  } catch (error) {
    console.error('Error calculating task distribution:', error);
    return [];
  }
}

async function calculateExpenseDistribution(groupCode) {
  try {
    const query = `
      SELECT 
        u.name,
        COUNT(e.id) as expense_count,
        COALESCE(SUM(e.amount), 0) as total_spent
      FROM users u
      LEFT JOIN expenses e ON u.id = e.payer_id
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `;
    
    const result = await global.pool.query(query, [groupCode]);
    return result.rows;
  } catch (error) {
    console.error('Error calculating expense distribution:', error);
    return [];
  }
}

async function calculateCompletionRates(groupCode) {
  try {
    const query = `
      SELECT 
        u.name,
        COUNT(t.id) as total_tasks,
        COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
    `;
    
    const result = await global.pool.query(query, [groupCode]);
    return result.rows.map(row => ({
      name: row.name,
      completionRate: row.total_tasks > 0 ? (row.completed_tasks / row.total_tasks) * 100 : 0
    }));
  } catch (error) {
    console.error('Error calculating completion rates:', error);
    return [];
  }
}

function calculateHarmonyScore(taskDist, expenseDist, completionRates) {
  let score = 100;
  const breakdown = {};
  const recommendations = [];
  
  // Task distribution fairness (30% of score)
  const taskCounts = taskDist.map(t => t.task_count);
  const taskVariance = calculateVariance(taskCounts);
  const taskFairness = Math.max(0, 100 - (taskVariance * 10));
  breakdown.taskFairness = taskFairness;
  score -= (100 - taskFairness) * 0.3;
  
  // Expense distribution fairness (30% of score)
  const expenseAmounts = expenseDist.map(e => parseFloat(e.total_spent));
  const expenseVariance = calculateVariance(expenseAmounts);
  const expenseFairness = Math.max(0, 100 - (expenseVariance * 0.01));
  breakdown.expenseFairness = expenseFairness;
  score -= (100 - expenseFairness) * 0.3;
  
  // Completion rate consistency (40% of score)
  const completionVariance = calculateVariance(completionRates.map(c => c.completionRate));
  const completionConsistency = Math.max(0, 100 - (completionVariance * 0.1));
  breakdown.completionConsistency = completionConsistency;
  score -= (100 - completionConsistency) * 0.4;
  
  // Generate recommendations
  if (taskFairness < 70) {
    recommendations.push('Consider redistributing tasks more evenly among roommates');
  }
  if (expenseFairness < 70) {
    recommendations.push('Review expense sharing to ensure fairness');
  }
  if (completionConsistency < 70) {
    recommendations.push('Focus on improving task completion consistency across all members');
  }
  
  return {
    overall: Math.max(0, Math.round(score)),
    breakdown,
    recommendations,
    trend: score > 75 ? 'positive' : score > 50 ? 'neutral' : 'needs_improvement'
  };
}

function calculateVariance(numbers) {
  if (numbers.length === 0) return 0;
  const mean = numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
  const squaredDiffs = numbers.map(num => Math.pow(num - mean, 2));
  return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / numbers.length;
}

module.exports = router;
