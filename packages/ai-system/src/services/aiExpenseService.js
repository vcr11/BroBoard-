
const OpenAIService = require('./openaiService');

class AIExpenseService {
  constructor(config = {}) {
    this.openaiService = new OpenAIService(config);
    this.categories = [
      'groceries', 'utilities', 'entertainment', 'transportation', 
      'healthcare', 'shopping', 'dining', 'education', 'other'
    ];
    this.patterns = new Map();
  }

  async categorizeExpense(description, amount = null) {
    try {
      const prompt = `Analyze this expense description and suggest the most appropriate category from: ${this.categories.join(', ')}.
      
      Description: "${description}"
      ${amount ? `Amount: $${amount}` : ''}
      
      Return a JSON object with:
      - category: the suggested category
      - confidence: confidence level (0-1)
      - reasoning: brief explanation
      - tags: array of relevant tags`;

      const response = await this.openaiService.analyzeText(prompt, 'expense');
      
      if (response.error) {
        return this.getFallbackCategorization(description);
      }

      return {
        category: response.category || 'other',
        confidence: response.confidence || 0.7,
        reasoning: response.reasoning || 'AI categorization',
        tags: response.tags || [],
        isAIGenerated: true
      };

    } catch (error) {
      console.error('AI expense categorization error:', error);
      return this.getFallbackCategorization(description);
    }
  }

  getFallbackCategorization(description) {
    const descLower = description.toLowerCase();
    
    const categoryKeywords = {
      'groceries': ['grocery', 'supermarket', 'food', 'walmart', 'target', 'kroger'],
      'utilities': ['electric', 'gas', 'water', 'internet', 'phone', 'utility'],
      'transportation': ['gas', 'fuel', 'uber', 'lyft', 'bus', 'train', 'parking'],
      'entertainment': ['movie', 'netflix', 'spotify', 'game', 'concert', 'entertainment'],
      'dining': ['restaurant', 'cafe', 'pizza', 'starbucks', 'mcdonalds', 'dinner'],
      'healthcare': ['doctor', 'pharmacy', 'medicine', 'hospital', 'dental', 'medical'],
      'shopping': ['amazon', 'store', 'clothing', 'shoes', 'online', 'purchase']
    };

    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => descLower.includes(keyword))) {
        return {
          category,
          confidence: 0.8,
          reasoning: 'Keyword-based categorization',
          tags: [category],
          isAIGenerated: false
        };
      }
    }

    return {
      category: 'other',
      confidence: 0.5,
      reasoning: 'Default categorization',
      tags: [],
      isAIGenerated: false
    };
  }

  async suggestSplit(expense, participants) {
    try {
      const prompt = `Suggest how to split this expense among participants:
      
      Expense: "${expense.description}" - $${expense.amount}
      Participants: ${participants.map(p => p.name).join(', ')}
      
      Consider:
      - Who would benefit most from this expense
      - Fair distribution based on the expense type
      - Common split patterns
      
      Return JSON with:
      - splitType: "equal", "custom", "percentage"
      - splits: array of {participantId, amount, percentage, reasoning}
      - reasoning: explanation for the split suggestion`;

      const response = await this.openaiService.generateResponse(prompt);
      
      if (response.error) {
        return this.getEqualSplit(expense.amount, participants);
      }

      try {
        const splitData = JSON.parse(response.text);
        return {
          ...splitData,
          isAIGenerated: true
        };
      } catch {
        return this.getEqualSplit(expense.amount, participants);
      }

    } catch (error) {
      console.error('AI split suggestion error:', error);
      return this.getEqualSplit(expense.amount, participants);
    }
  }

  getEqualSplit(amount, participants) {
    const splitAmount = Math.round((amount / participants.length) * 100) / 100;
    const splits = participants.map(participant => ({
      participantId: participant.id,
      amount: splitAmount,
      percentage: Math.round((100 / participants.length) * 100) / 100,
      reasoning: 'Equal split among all participants'
    }));

    return {
      splitType: 'equal',
      splits,
      reasoning: 'Equal distribution among all participants',
      isAIGenerated: false
    };
  }

  async detectAnomalies(expenses, userPatterns = {}) {
    try {
      const recentExpenses = expenses.slice(-30); // Last 30 expenses
      const totalAmount = recentExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const avgAmount = totalAmount / recentExpenses.length;

      const anomalies = [];

      // Check for unusually high amounts
      recentExpenses.forEach(expense => {
        if (expense.amount > avgAmount * 3) {
          anomalies.push({
            type: 'high_amount',
            expense,
            severity: 'high',
            message: `This expense (${expense.amount}) is significantly higher than your average (${avgAmount.toFixed(2)})`
          });
        }
      });

      // Check for unusual categories
      const categoryFrequency = {};
      recentExpenses.forEach(expense => {
        categoryFrequency[expense.category] = (categoryFrequency[expense.category] || 0) + 1;
      });

      // Check for duplicate expenses
      const duplicates = this.findDuplicateExpenses(recentExpenses);
      duplicates.forEach(duplicate => {
        anomalies.push({
          type: 'duplicate',
          expenses: duplicate,
          severity: 'medium',
          message: 'Potential duplicate expenses detected'
        });
      });

      return {
        anomalies,
        summary: {
          totalChecked: recentExpenses.length,
          anomaliesFound: anomalies.length,
          averageAmount: avgAmount,
          totalAmount
        }
      };

    } catch (error) {
      console.error('Anomaly detection error:', error);
      return {
        anomalies: [],
        summary: { error: 'Failed to detect anomalies' }
      };
    }
  }

  findDuplicateExpenses(expenses) {
    const duplicates = [];
    const seen = new Map();

    expenses.forEach(expense => {
      const key = `${expense.description.toLowerCase()}_${expense.amount}_${expense.category}`;
      if (seen.has(key)) {
        duplicates.push([seen.get(key), expense]);
      } else {
        seen.set(key, expense);
      }
    });

    return duplicates;
  }

  async generateSpendingInsights(expenses, timeframe = 'month') {
    try {
      const prompt = `Analyze these expenses and provide spending insights:
      
      ${expenses.slice(-20).map(e => `${e.description}: $${e.amount} (${e.category})`).join('\n')}
      
      Provide insights for the last ${timeframe} including:
      - Top spending categories
      - Spending patterns
      - Budget recommendations
      - Areas for potential savings
      
      Return as JSON with: {categories, patterns, recommendations, savings}`;

      const response = await this.openaiService.generateResponse(prompt);
      
      if (response.error) {
        return this.getBasicInsights(expenses);
      }

      try {
        const insights = JSON.parse(response.text);
        return {
          ...insights,
          isAIGenerated: true,
          timeframe
        };
      } catch {
        return this.getBasicInsights(expenses);
      }

    } catch (error) {
      console.error('Spending insights error:', error);
      return this.getBasicInsights(expenses);
    }
  }

  getBasicInsights(expenses) {
    const categoryTotals = {};
    expenses.forEach(expense => {
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
    });

    const topCategories = Object.entries(categoryTotals)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);

    return {
      categories: topCategories,
      patterns: ['Regular spending detected'],
      recommendations: ['Track expenses regularly', 'Set category budgets'],
      savings: ['Consider generic brands', 'Look for discounts'],
      isAIGenerated: false
    };
  }

  async predictMonthlySpending(expenses, category = null) {
    const currentMonth = new Date().getMonth();
    const monthlyExpenses = expenses.filter(exp => 
      new Date(exp.created_at).getMonth() === currentMonth
    );

    let filteredExpenses = monthlyExpenses;
    if (category) {
      filteredExpenses = monthlyExpenses.filter(exp => exp.category === category);
    }

    const totalSpent = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const daysInMonth = new Date(new Date().getFullYear(), currentMonth + 1, 0).getDate();
    const daysPassed = new Date().getDate();
    
    const predictedTotal = (totalSpent / daysPassed) * daysInMonth;

    return {
      currentSpending: totalSpent,
      predictedTotal: Math.round(predictedTotal * 100) / 100,
      category: category || 'all',
      confidence: daysPassed > 7 ? 0.8 : 0.6,
      daysRemaining: daysInMonth - daysPassed
    };
  }
}

module.exports = AIExpenseService;
