class AIExpenseService {
  static categorizeExpense(description) {
    if (!description || typeof description !== 'string') {
      return 'other';
    }

    const desc = description.toLowerCase();

    // Food & Dining
    if (desc.includes('restaurant') || desc.includes('food') || desc.includes('grocery') || 
        desc.includes('dining') || desc.includes('lunch') || desc.includes('dinner') ||
        desc.includes('breakfast') || desc.includes('coffee') || desc.includes('pizza') ||
        desc.includes('mcdonalds') || desc.includes('subway') || desc.includes('starbucks') ||
        desc.includes('supermarket') || desc.includes('market')) {
      return 'food';
    }

    // Transportation
    if (desc.includes('gas') || desc.includes('fuel') || desc.includes('uber') || 
        desc.includes('lyft') || desc.includes('taxi') || desc.includes('bus') ||
        desc.includes('train') || desc.includes('parking') || desc.includes('metro') ||
        desc.includes('transport')) {
      return 'transportation';
    }

    // Utilities
    if (desc.includes('electric') || desc.includes('water') || desc.includes('internet') ||
        desc.includes('phone') || desc.includes('utility') || desc.includes('bill') ||
        desc.includes('rent') || desc.includes('mortgage') || desc.includes('heating') ||
        desc.includes('cooling')) {
      return 'utilities';
    }

    // Entertainment
    if (desc.includes('movie') || desc.includes('cinema') || desc.includes('netflix') ||
        desc.includes('spotify') || desc.includes('game') || desc.includes('entertainment') ||
        desc.includes('concert') || desc.includes('theater') || desc.includes('club') ||
        desc.includes('bar') || desc.includes('party')) {
      return 'entertainment';
    }

    // Shopping
    if (desc.includes('amazon') || desc.includes('store') || desc.includes('shop') ||
        desc.includes('clothes') || desc.includes('clothing') || desc.includes('mall') ||
        desc.includes('purchase') || desc.includes('buy')) {
      return 'shopping';
    }

    // Health & Medical
    if (desc.includes('doctor') || desc.includes('hospital') || desc.includes('medical') ||
        desc.includes('pharmacy') || desc.includes('medicine') || desc.includes('health') ||
        desc.includes('dental') || desc.includes('clinic')) {
      return 'health';
    }

    return 'other';
  }

  static async analyzeSpendingPatternsFromDB(groupCode, days = 30) {
    try {
      const pool = require('../models/database');

      const result = await pool.query(`
        SELECT 
          e.category,
          e.amount,
          e.description,
          e.created_at,
          u.name as payer_name
        FROM expenses e
        JOIN users u ON e.payer_id = u.id
        WHERE u.group_code = $1 
        AND e.created_at >= NOW() - INTERVAL '${days} days'
        ORDER BY e.created_at DESC
      `, [groupCode]);

      const expenses = result.rows;
      const analysis = this.analyzeSpendingPatterns(expenses);

      return analysis;
    } catch (error) {
      console.error('Error analyzing spending patterns from DB:', error);
      return {
        patterns: {},
        insights: [{
          type: 'error',
          message: 'Failed to analyze spending patterns',
          severity: 'error'
        }],
        predictions: {},
        anomalies: []
      };
    }
  }

  static analyzeSpendingPatterns(expenses) {
    const patterns = {};
    const insights = [];
    const anomalies = [];

    if (!expenses || expenses.length === 0) {
      return {
        patterns,
        insights: [{
          type: 'no_data',
          message: 'No expense data available for analysis',
          severity: 'info'
        }],
        predictions: {},
        anomalies
      };
    }

    // Analyze spending by category
    expenses.forEach(expense => {
      const category = expense.category || 'other';
      const amount = parseFloat(expense.amount) || 0;

      if (!patterns[category]) {
        patterns[category] = {
          total: 0,
          count: 0,
          average: 0,
          transactions: []
        };
      }

      patterns[category].total += amount;
      patterns[category].count += 1;
      patterns[category].transactions.push({
        amount,
        date: expense.created_at,
        description: expense.description
      });
    });

    // Calculate averages
    Object.keys(patterns).forEach(category => {
      patterns[category].average = patterns[category].count > 0 ? patterns[category].total / patterns[category].count : 0;
    });

    // Generate insights
    const totalSpending = Object.values(patterns).reduce((sum, pattern) => sum + pattern.total, 0);
    const avgDailySpending = totalSpending / 30; // Assuming data is for the last 30 days

    if (totalSpending > 1000) {
      insights.push({
        type: 'high_spending',
        message: `High spending detected: $${totalSpending.toFixed(2)} in the last 30 days`,
        severity: 'warning'
      });
    }

    if (avgDailySpending > 50) {
      insights.push({
        type: 'daily_spending',
        message: `Average daily spending is $${avgDailySpending.toFixed(2)}`,
        severity: 'info'
      });
    }

    // Find top spending category
    const sortedCategories = Object.entries(patterns).sort((a, b) => b[1].total - a[1].total);
    const topCategory = sortedCategories.length > 0 ? sortedCategories[0] : null;

    if (topCategory) {
      insights.push({
        type: 'top_category',
        message: `Highest spending category: ${topCategory[0]} ($${topCategory[1].total.toFixed(2)})`,
        severity: 'info'
      });
    }

    // Detect anomalies (unusually high expenses)
    expenses.forEach(expense => {
      const amount = parseFloat(expense.amount) || 0;
      const category = expense.category || 'other';
      const categoryPattern = patterns[category];

      if (categoryPattern && amount > (categoryPattern.average * 3)) {
        anomalies.push({
          type: 'unusual_expense',
          message: `Unusually high ${category} expense: $${amount.toFixed(2)} (${expense.description})`,
          severity: 'warning',
          amount,
          category,
          description: expense.description
        });
      }
    });

    // Generate predictions
    const predictions = {
      nextMonthSpending: totalSpending * 1.05, // 5% increase prediction
      topCategories: sortedCategories
        .slice(0, 3)
        .map(([category, data]) => ({
          category,
          predictedAmount: data.total * 1.05,
          confidence: 0.75
        }))
    };

    return {
      patterns,
      insights,
      predictions,
      anomalies,
      totalSpending,
      avgDailySpending
    };
  }

  static async generateExpenseRecommendations(groupCode) {
    try {
      const analysis = await this.analyzeSpendingPatternsFromDB(groupCode, 30);
      const recommendations = [];

      // Budget recommendations based on spending patterns
      Object.entries(analysis.patterns).forEach(([category, data]) => {
        if (data.total > 300) {
          recommendations.push({
            type: 'budget_limit',
            category,
            message: `Consider setting a monthly budget of $${(data.total * 0.9).toFixed(2)} for ${category}`,
            currentAmount: data.total,
            suggestedAmount: data.total * 0.9,
            priority: 'medium'
          });
        }
      });

      // General recommendations
      if (analysis.totalSpending > 1000) {
        recommendations.push({
          type: 'general',
          message: 'Consider reviewing your spending habits to identify potential savings',
          priority: 'high'
        });
      }

      if (analysis.anomalies.length > 0) {
        recommendations.push({
          type: 'anomaly_review',
          message: `Review ${analysis.anomalies.length} unusual expenses detected this month`,
          priority: 'medium'
        });
      }

      return recommendations;
    } catch (error) {
      console.error('Error generating expense recommendations:', error);
      return [];
    }
  }
}

module.exports = AIExpenseService;