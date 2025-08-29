
class AIExpenseService {
  constructor() {
    this.expenseCategories = {
      'groceries': ['grocery', 'food', 'supermarket', 'walmart', 'target', 'costco', 'milk', 'bread', 'vegetables'],
      'utilities': ['electric', 'gas', 'water', 'internet', 'phone', 'utility', 'bill', 'energy'],
      'rent': ['rent', 'housing', 'apartment', 'lease', 'property'],
      'transportation': ['gas', 'fuel', 'uber', 'lyft', 'taxi', 'bus', 'train', 'parking'],
      'entertainment': ['movie', 'game', 'netflix', 'spotify', 'entertainment', 'fun', 'recreation'],
      'household': ['cleaning', 'supplies', 'toilet paper', 'detergent', 'household', 'maintenance'],
      'medical': ['doctor', 'medicine', 'pharmacy', 'medical', 'health', 'hospital'],
      'other': []
    };
  }

  // Auto-categorize expenses using AI
  categorizeExpense(description, amount) {
    const lowerDesc = description.toLowerCase();
    let bestMatch = { category: 'other', confidence: 0 };
    
    Object.entries(this.expenseCategories).forEach(([category, keywords]) => {
      let matches = 0;
      keywords.forEach(keyword => {
        if (lowerDesc.includes(keyword)) {
          matches++;
        }
      });
      
      const confidence = (matches / Math.max(keywords.length, 1)) * 100;
      
      if (confidence > bestMatch.confidence) {
        bestMatch = { category, confidence };
      }
    });
    
    // Special rules based on amount
    if (amount > 500 && lowerDesc.includes('rent')) {
      bestMatch = { category: 'rent', confidence: 95 };
    } else if (amount > 100 && (lowerDesc.includes('electric') || lowerDesc.includes('utility'))) {
      bestMatch = { category: 'utilities', confidence: 90 };
    }
    
    return {
      suggestedCategory: bestMatch.category,
      confidence: bestMatch.confidence,
      alternatives: this.getAlternativeCategories(lowerDesc, bestMatch.category)
    };
  }

  getAlternativeCategories(description, excludeCategory) {
    const alternatives = [];
    
    Object.entries(this.expenseCategories).forEach(([category, keywords]) => {
      if (category === excludeCategory) return;
      
      const matches = keywords.filter(keyword => description.includes(keyword)).length;
      if (matches > 0) {
        alternatives.push({ category, matches });
      }
    });
    
    return alternatives
      .sort((a, b) => b.matches - a.matches)
      .slice(0, 2)
      .map(alt => alt.category);
  }

  // Analyze spending patterns
  async analyzeSpendingPatterns(groupCode, timeRange = 30) {
    try {
      const query = `
        SELECT 
          category,
          COUNT(*) as frequency,
          AVG(amount) as avg_amount,
          SUM(amount) as total_amount,
          EXTRACT(DOW FROM created_at) as day_of_week,
          EXTRACT(HOUR FROM created_at) as hour_of_day
        FROM expenses 
        WHERE group_code = $1 
        AND created_at >= NOW() - INTERVAL '${timeRange} days'
        GROUP BY category, EXTRACT(DOW FROM created_at), EXTRACT(HOUR FROM created_at)
        ORDER BY total_amount DESC
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      
      return this.processSpendingPatterns(result.rows);
      
    } catch (error) {
      console.error('Error analyzing spending patterns:', error);
      return { patterns: [], insights: [], anomalies: [] };
    }
  }

  processSpendingPatterns(data) {
    const categoryTotals = {};
    const dayPatterns = {};
    const hourPatterns = {};
    
    data.forEach(row => {
      const category = row.category;
      const amount = parseFloat(row.total_amount);
      const dayOfWeek = parseInt(row.day_of_week);
      const hour = parseInt(row.hour_of_day);
      
      // Category totals
      categoryTotals[category] = (categoryTotals[category] || 0) + amount;
      
      // Day patterns
      dayPatterns[dayOfWeek] = (dayPatterns[dayOfWeek] || 0) + amount;
      
      // Hour patterns
      hourPatterns[hour] = (hourPatterns[hour] || 0) + amount;
    });
    
    const insights = this.generateSpendingInsights(categoryTotals, dayPatterns, hourPatterns);
    const anomalies = this.detectSpendingAnomalies(data);
    
    return {
      patterns: {
        byCategory: categoryTotals,
        byDayOfWeek: dayPatterns,
        byHour: hourPatterns
      },
      insights,
      anomalies
    };
  }

  generateSpendingInsights(categories, days, hours) {
    const insights = [];
    
    // Top spending category
    const topCategory = Object.entries(categories)
      .sort(([,a], [,b]) => b - a)[0];
    
    if (topCategory) {
      insights.push({
        type: 'category',
        message: `Highest spending category: ${topCategory[0]} ($${topCategory[1].toFixed(2)})`,
        severity: 'info'
      });
    }
    
    // Peak spending day
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const peakDay = Object.entries(days)
      .sort(([,a], [,b]) => b - a)[0];
    
    if (peakDay) {
      insights.push({
        type: 'timing',
        message: `Peak spending day: ${dayNames[peakDay[0]]} ($${peakDay[1].toFixed(2)})`,
        severity: 'info'
      });
    }
    
    // Budget warnings
    const totalSpending = Object.values(categories).reduce((sum, amount) => sum + amount, 0);
    if (totalSpending > 1000) {
      insights.push({
        type: 'budget',
        message: `High monthly spending detected: $${totalSpending.toFixed(2)}`,
        severity: 'warning'
      });
    }
    
    return insights;
  }

  detectSpendingAnomalies(data) {
    const anomalies = [];
    const categoryAverages = {};
    
    // Calculate average spending per category
    data.forEach(row => {
      const category = row.category;
      const amount = parseFloat(row.avg_amount);
      
      if (!categoryAverages[category]) {
        categoryAverages[category] = { total: 0, count: 0, amounts: [] };
      }
      
      categoryAverages[category].total += amount;
      categoryAverages[category].count += 1;
      categoryAverages[category].amounts.push(amount);
    });
    
    // Detect unusual spending
    Object.entries(categoryAverages).forEach(([category, data]) => {
      const avg = data.total / data.count;
      const sortedAmounts = data.amounts.sort((a, b) => b - a);
      const highest = sortedAmounts[0];
      
      if (highest > avg * 2.5) { // 250% above average
        anomalies.push({
          type: 'unusual_spending',
          category,
          message: `Unusually high ${category} expense: $${highest.toFixed(2)} (avg: $${avg.toFixed(2)})`,
          severity: 'warning'
        });
      }
    });
    
    return anomalies;
  }

  // OCR simulation for receipt scanning
  async processReceiptData(receiptText) {
    // Simulate OCR processing - in real implementation, integrate with OCR service
    const lines = receiptText.split('\n');
    const expenses = [];
    
    lines.forEach(line => {
      const amountMatch = line.match(/\$?(\d+\.?\d{0,2})/);
      const descMatch = line.match(/^([a-zA-Z\s]+)/);
      
      if (amountMatch && descMatch && parseFloat(amountMatch[1]) > 0.01) {
        const amount = parseFloat(amountMatch[1]);
        const description = descMatch[1].trim();
        
        if (description.length > 2) { // Valid description
          const categorization = this.categorizeExpense(description, amount);
          
          expenses.push({
            description,
            amount,
            suggestedCategory: categorization.suggestedCategory,
            confidence: categorization.confidence
          });
        }
      }
    });
    
    return {
      extractedExpenses: expenses,
      totalAmount: expenses.reduce((sum, exp) => sum + exp.amount, 0),
      processingConfidence: expenses.length > 0 ? 85 : 20
    };
  }

  // Expense recommendations
  async generateExpenseRecommendations(groupCode) {
    try {
      const patterns = await this.analyzeSpendingPatterns(groupCode);
      const recommendations = [];
      
      // Budget recommendations
      const totalSpending = Object.values(patterns.patterns.byCategory)
        .reduce((sum, amount) => sum + amount, 0);
      
      if (totalSpending > 0) {
        const avgPerCategory = totalSpending / Object.keys(patterns.patterns.byCategory).length;
        
        Object.entries(patterns.patterns.byCategory).forEach(([category, amount]) => {
          if (amount > avgPerCategory * 1.5) {
            recommendations.push({
              type: 'budget',
              priority: 'high',
              message: `Consider reducing ${category} expenses by 15-20%`,
              currentAmount: amount,
              suggestedAmount: amount * 0.85
            });
          }
        });
      }
      
      // Timing recommendations
      const peakSpendingDay = Object.entries(patterns.patterns.byDayOfWeek)
        .sort(([,a], [,b]) => b - a)[0];
      
      if (peakSpendingDay && peakSpendingDay[1] > totalSpending * 0.3) {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        recommendations.push({
          type: 'timing',
          priority: 'medium',
          message: `High spending on ${dayNames[peakSpendingDay[0]]}s - consider spreading purchases throughout the week`
        });
      }
      
      return recommendations;
      
    } catch (error) {
      console.error('Error generating recommendations:', error);
      return [];
    }
  }
}

const pool = require('../models/database');

class AIExpenseService {
  constructor() {
    this.categories = {
      'food': ['grocery', 'restaurant', 'takeout', 'snack', 'meal', 'dinner', 'lunch', 'breakfast'],
      'utilities': ['electric', 'gas', 'water', 'internet', 'wifi', 'phone', 'cable'],
      'transportation': ['gas', 'uber', 'taxi', 'bus', 'train', 'car', 'parking'],
      'household': ['cleaning', 'supplies', 'furniture', 'repair', 'maintenance'],
      'entertainment': ['movie', 'game', 'concert', 'subscription', 'netflix', 'spotify'],
      'shopping': ['clothes', 'electronics', 'amazon', 'target', 'walmart'],
      'health': ['doctor', 'pharmacy', 'medicine', 'hospital', 'dental'],
      'miscellaneous': []
    };
  }

  categorizeExpense(description, amount) {
    const desc = description.toLowerCase();
    
    for (const [category, keywords] of Object.entries(this.categories)) {
      if (category === 'miscellaneous') continue;
      
      for (const keyword of keywords) {
        if (desc.includes(keyword)) {
          return {
            category,
            confidence: 0.8,
            reason: `Matched keyword "${keyword}"`
          };
        }
      }
    }

    return {
      category: 'miscellaneous',
      confidence: 0.5,
      reason: 'No specific category match found'
    };
  }

  async analyzeSpendingPatterns(groupCode, days = 30) {
    try {
      const result = await pool.query(`
        SELECT 
          category,
          SUM(amount) as total_amount,
          COUNT(*) as expense_count,
          AVG(amount) as avg_amount
        FROM expenses e
        JOIN users u ON e.payer_id = u.id
        WHERE u.group_code = $1 
        AND e.created_at >= NOW() - INTERVAL '${days} days'
        GROUP BY category
        ORDER BY total_amount DESC
      `, [groupCode]);

      const patterns = {
        byCategory: {},
        insights: [],
        recommendations: []
      };

      let totalSpending = 0;
      result.rows.forEach(row => {
        const amount = parseFloat(row.total_amount);
        patterns.byCategory[row.category] = amount;
        totalSpending += amount;
      });

      // Generate insights
      const sortedCategories = Object.entries(patterns.byCategory)
        .sort(([,a], [,b]) => b - a);

      if (sortedCategories.length > 0) {
        const topCategory = sortedCategories[0];
        const topPercentage = (topCategory[1] / totalSpending) * 100;

        patterns.insights.push({
          message: `${topCategory[0]} represents ${topPercentage.toFixed(1)}% of your spending`,
          severity: topPercentage > 50 ? 'warning' : 'info'
        });

        // Generate recommendations
        if (topCategory[0] === 'food' && topPercentage > 40) {
          patterns.recommendations.push({
            message: 'Consider meal planning to reduce food expenses',
            currentAmount: topCategory[1],
            suggestedAmount: topCategory[1] * 0.8
          });
        }

        if (topCategory[0] === 'entertainment' && topPercentage > 25) {
          patterns.recommendations.push({
            message: 'Look for free entertainment alternatives',
            currentAmount: topCategory[1],
            suggestedAmount: topCategory[1] * 0.7
          });
        }
      }

      return patterns;

    } catch (error) {
      console.error('Error analyzing spending patterns:', error);
      return { byCategory: {}, insights: [], recommendations: [] };
    }
  }

  generateAnomalies(expenses, patterns) {
    const anomalies = [];
    
    // Find unusually high expenses
    const amounts = expenses.map(e => e.amount);
    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const stdDev = Math.sqrt(amounts.reduce((acc, val) => acc + Math.pow(val - avgAmount, 2), 0) / amounts.length);
    
    expenses.forEach(expense => {
      if (expense.amount > avgAmount + (2 * stdDev)) {
        anomalies.push({
          message: `Unusually high ${expense.category} expense: $${expense.amount}`,
          expense: expense,
          severity: 'warning'
        });
      }
    });

    return anomalies;
  }
}

module.exports = new AIExpenseService();
