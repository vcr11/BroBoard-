
class AIExpenseService {
  constructor() {
    this.categoryKeywords = {
      groceries: ['grocery', 'food', 'supermarket', 'walmart', 'costco', 'trader joe', 'whole foods', 'safeway'],
      utilities: ['electric', 'gas', 'water', 'internet', 'phone', 'cable', 'utility', 'pge', 'comcast'],
      transportation: ['gas', 'uber', 'lyft', 'bus', 'train', 'parking', 'metro', 'taxi'],
      entertainment: ['movie', 'netflix', 'spotify', 'game', 'concert', 'bar', 'restaurant'],
      healthcare: ['pharmacy', 'doctor', 'hospital', 'medical', 'dental', 'cvs', 'walgreens'],
      shopping: ['amazon', 'target', 'mall', 'store', 'clothing', 'shoes'],
      rent: ['rent', 'mortgage', 'housing'],
      other: []
    };
  }

  categorizeExpense(description) {
    const desc = description.toLowerCase();
    
    for (const [category, keywords] of Object.entries(this.categoryKeywords)) {
      if (keywords.some(keyword => desc.includes(keyword))) {
        return category;
      }
    }
    
    return 'other';
  }

  analyzeSpendingPatterns(expenses) {
    const analysis = {
      totalSpent: 0,
      categoryBreakdown: {},
      monthlyTrends: {},
      insights: [],
      recommendations: []
    };

    // Calculate totals and breakdowns
    expenses.forEach(expense => {
      const amount = parseFloat(expense.amount);
      const category = this.categorizeExpense(expense.description);
      
      analysis.totalSpent += amount;
      
      if (!analysis.categoryBreakdown[category]) {
        analysis.categoryBreakdown[category] = 0;
      }
      analysis.categoryBreakdown[category] += amount;
    });

    // Generate insights
    analysis.insights = this.generateInsights(analysis);
    analysis.recommendations = this.generateRecommendations(analysis);

    return analysis;
  }

  generateInsights(analysis) {
    const insights = [];
    const { categoryBreakdown, totalSpent } = analysis;

    // High spending categories
    Object.entries(categoryBreakdown).forEach(([category, amount]) => {
      const percentage = (amount / totalSpent) * 100;
      
      if (percentage > 30) {
        insights.push({
          type: 'high_spending',
          category,
          message: `${category} accounts for ${percentage.toFixed(1)}% of total spending`,
          severity: 'warning'
        });
      }
    });

    // Spending anomalies
    const avgCategorySpending = totalSpent / Object.keys(categoryBreakdown).length;
    Object.entries(categoryBreakdown).forEach(([category, amount]) => {
      if (amount > avgCategorySpending * 2) {
        insights.push({
          type: 'anomaly',
          category,
          message: `Unusually high spending in ${category}: $${amount.toFixed(2)}`,
          severity: 'info'
        });
      }
    });

    return insights;
  }

  generateRecommendations(analysis) {
    const recommendations = [];
    const { categoryBreakdown, totalSpent } = analysis;

    // Budget recommendations
    Object.entries(categoryBreakdown).forEach(([category, amount]) => {
      const percentage = (amount / totalSpent) * 100;
      
      if (category === 'entertainment' && percentage > 20) {
        recommendations.push({
          type: 'budget_optimization',
          category,
          message: `Consider reducing entertainment spending by 10-15%`,
          currentAmount: amount,
          suggestedAmount: amount * 0.85,
          potentialSavings: amount * 0.15
        });
      }
      
      if (category === 'groceries' && percentage > 25) {
        recommendations.push({
          type: 'budget_optimization',
          category,
          message: `Try meal planning and bulk buying to reduce grocery costs`,
          currentAmount: amount,
          suggestedAmount: amount * 0.9,
          potentialSavings: amount * 0.1
        });
      }
    });

    return recommendations;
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

  predictFutureSpending(historicalData, timeframe = 'month') {
    // Simple trend-based prediction
    if (historicalData.length < 2) {
      return { prediction: 0, confidence: 'low' };
    }

    const totalSpending = historicalData.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const avgMonthlySpending = totalSpending / (historicalData.length / 30); // Assuming daily data

    let multiplier = 1;
    if (timeframe === 'week') multiplier = 0.25;
    if (timeframe === 'quarter') multiplier = 3;
    if (timeframe === 'year') multiplier = 12;

    return {
      prediction: avgMonthlySpending * multiplier,
      confidence: historicalData.length > 90 ? 'high' : 'medium',
      trend: this.calculateTrend(historicalData)
    };
  }

  calculateTrend(data) {
    if (data.length < 7) return 'stable';
    
    const recent = data.slice(-7).reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const previous = data.slice(-14, -7).reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    
    const change = ((recent - previous) / previous) * 100;
    
    if (change > 10) return 'increasing';
    if (change < -10) return 'decreasing';
    return 'stable';
  }
}

module.exports = new AIExpenseService();
