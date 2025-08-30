
class ExpenseIntelligence {
  constructor(config = {}) {
    this.config = config;
    this.isHealthy = true;
  }

  async initialize() {
    console.log('💰 Initializing Expense Intelligence Service...');
    this.isHealthy = true;
    return { success: true };
  }

  async categorizeExpense(expenseData) {
    try {
      const category = this.predictCategory(expenseData);
      const confidence = this.calculateCategoryConfidence(expenseData, category);
      
      return {
        category,
        confidence,
        alternatives: this.getAlternativeCategories(expenseData),
        reasoning: this.generateCategoryReasoning(expenseData, category)
      };
    } catch (error) {
      console.error('Expense categorization error:', error);
      return { error: error.message };
    }
  }

  async suggestSplit(expense, participants) {
    try {
      const splitSuggestions = {
        equal: this.calculateEqualSplit(expense, participants),
        proportional: this.calculateProportionalSplit(expense, participants),
        custom: this.suggestCustomSplit(expense, participants)
      };

      return {
        suggestions: splitSuggestions,
        recommended: 'equal',
        reasoning: 'Equal split is recommended for shared household expenses'
      };
    } catch (error) {
      console.error('Split suggestion error:', error);
      return { error: error.message };
    }
  }

  async detectAnomalies(expenses) {
    try {
      const anomalies = [];
      
      // Detect unusually high expenses
      const averageAmount = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0) / expenses.length;
      const threshold = averageAmount * 2;
      
      expenses.forEach(expense => {
        if (parseFloat(expense.amount) > threshold) {
          anomalies.push({
            type: 'high_amount',
            expense,
            severity: 'medium',
            message: `Expense of $${expense.amount} is unusually high compared to average of $${averageAmount.toFixed(2)}`
          });
        }
      });

      // Detect frequent expenses in same category
      const categoryFrequency = {};
      expenses.forEach(expense => {
        categoryFrequency[expense.category] = (categoryFrequency[expense.category] || 0) + 1;
      });

      Object.entries(categoryFrequency).forEach(([category, count]) => {
        if (count > 10) {
          anomalies.push({
            type: 'frequent_category',
            category,
            count,
            severity: 'low',
            message: `High frequency of ${category} expenses (${count} times)`
          });
        }
      });

      return { anomalies, totalChecked: expenses.length };
    } catch (error) {
      console.error('Anomaly detection error:', error);
      return { error: error.message };
    }
  }

  predictCategory(expenseData) {
    const description = (expenseData.description || '').toLowerCase();
    
    // Simple keyword-based categorization
    if (description.includes('grocery') || description.includes('food') || description.includes('restaurant')) {
      return 'Food & Dining';
    }
    if (description.includes('rent') || description.includes('utilities') || description.includes('electric') || description.includes('water')) {
      return 'Housing';
    }
    if (description.includes('gas') || description.includes('uber') || description.includes('transport')) {
      return 'Transportation';
    }
    if (description.includes('movie') || description.includes('entertainment') || description.includes('netflix')) {
      return 'Entertainment';
    }
    
    return 'Other';
  }

  calculateCategoryConfidence(expenseData, category) {
    // Simple confidence calculation based on keyword matches
    const description = (expenseData.description || '').toLowerCase();
    let confidence = 0.5;
    
    const categoryKeywords = {
      'Food & Dining': ['grocery', 'food', 'restaurant', 'dining', 'cafe'],
      'Housing': ['rent', 'utilities', 'electric', 'water', 'gas bill'],
      'Transportation': ['gas', 'uber', 'transport', 'bus', 'taxi'],
      'Entertainment': ['movie', 'entertainment', 'netflix', 'spotify', 'game']
    };
    
    const keywords = categoryKeywords[category] || [];
    const matches = keywords.filter(keyword => description.includes(keyword)).length;
    
    confidence += (matches / keywords.length) * 0.4;
    
    return Math.min(confidence, 0.95);
  }

  getAlternativeCategories(expenseData) {
    const categories = ['Food & Dining', 'Housing', 'Transportation', 'Entertainment', 'Other'];
    const predicted = this.predictCategory(expenseData);
    
    return categories.filter(cat => cat !== predicted).slice(0, 2);
  }

  generateCategoryReasoning(expenseData, category) {
    return `Categorized as "${category}" based on expense description analysis.`;
  }

  calculateEqualSplit(expense, participants) {
    const amount = parseFloat(expense.amount);
    const splitAmount = amount / participants.length;
    
    return participants.map(participant => ({
      userId: participant.id,
      name: participant.name,
      amount: splitAmount.toFixed(2)
    }));
  }

  calculateProportionalSplit(expense, participants) {
    // For now, return equal split (could be enhanced with income data)
    return this.calculateEqualSplit(expense, participants);
  }

  suggestCustomSplit(expense, participants) {
    // Suggest custom split based on expense type
    const category = this.predictCategory(expense);
    
    if (category === 'Food & Dining') {
      return this.calculateEqualSplit(expense, participants);
    }
    
    return this.calculateEqualSplit(expense, participants);
  }
}

module.exports = ExpenseIntelligence;
