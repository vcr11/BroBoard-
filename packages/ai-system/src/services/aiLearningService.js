
const fs = require('fs').promises;
const path = require('path');

class AILearningService {
  constructor(config = {}) {
    this.learningDataPath = config.learningDataPath || path.join(__dirname, '../../../backend/data/ai_learning.json');
    this.userPatterns = new Map();
    this.taskPatterns = new Map();
    this.expensePatterns = new Map();
    this.isLearningEnabled = config.learningEnabled !== false;
  }

  async initialize() {
    try {
      await this.loadLearningData();
      console.log('✅ AI Learning Service initialized');
    } catch (error) {
      console.error('❌ AI Learning Service initialization failed:', error);
    }
  }

  async loadLearningData() {
    try {
      const data = await fs.readFile(this.learningDataPath, 'utf8');
      const learningData = JSON.parse(data);
      
      this.userPatterns = new Map(learningData.userPatterns || []);
      this.taskPatterns = new Map(learningData.taskPatterns || []);
      this.expensePatterns = new Map(learningData.expensePatterns || []);
    } catch (error) {
      console.log('📚 No existing learning data found, starting fresh');
      await this.saveLearningData();
    }
  }

  async saveLearningData() {
    try {
      const learningData = {
        userPatterns: Array.from(this.userPatterns.entries()),
        taskPatterns: Array.from(this.taskPatterns.entries()),
        expensePatterns: Array.from(this.expensePatterns.entries()),
        lastUpdated: new Date().toISOString()
      };

      await fs.writeFile(this.learningDataPath, JSON.stringify(learningData, null, 2));
    } catch (error) {
      console.error('Failed to save learning data:', error);
    }
  }

  async learnFromTaskCompletion(userId, taskData) {
    if (!this.isLearningEnabled) return;

    const userPattern = this.userPatterns.get(userId) || {
      completionTimes: [],
      preferredCategories: {},
      workingHours: {},
      productivity: []
    };

    // Learn completion time
    if (taskData.completedAt && taskData.createdAt) {
      const completionTime = new Date(taskData.completedAt) - new Date(taskData.createdAt);
      userPattern.completionTimes.push(completionTime);
      
      // Keep only last 50 entries
      if (userPattern.completionTimes.length > 50) {
        userPattern.completionTimes.shift();
      }
    }

    // Learn category preferences
    if (taskData.category) {
      userPattern.preferredCategories[taskData.category] = 
        (userPattern.preferredCategories[taskData.category] || 0) + 1;
    }

    // Learn working hours
    if (taskData.completedAt) {
      const hour = new Date(taskData.completedAt).getHours();
      userPattern.workingHours[hour] = (userPattern.workingHours[hour] || 0) + 1;
    }

    this.userPatterns.set(userId, userPattern);
    await this.saveLearningData();
  }

  async learnFromExpense(userId, expenseData) {
    if (!this.isLearningEnabled) return;

    const userPattern = this.userPatterns.get(userId) || {
      spendingPatterns: {},
      categoryFrequency: {},
      amountRanges: {}
    };

    // Learn spending patterns
    if (expenseData.category) {
      const category = expenseData.category;
      if (!userPattern.spendingPatterns[category]) {
        userPattern.spendingPatterns[category] = [];
      }
      
      userPattern.spendingPatterns[category].push(expenseData.amount);
      userPattern.categoryFrequency[category] = 
        (userPattern.categoryFrequency[category] || 0) + 1;

      // Keep only last 100 entries per category
      if (userPattern.spendingPatterns[category].length > 100) {
        userPattern.spendingPatterns[category].shift();
      }
    }

    this.userPatterns.set(userId, userPattern);
    await this.saveLearningData();
  }

  getPredictedTaskTime(userId, taskCategory) {
    const userPattern = this.userPatterns.get(userId);
    if (!userPattern || !userPattern.completionTimes.length) {
      return this.getDefaultTaskTime(taskCategory);
    }

    const avgTime = userPattern.completionTimes.reduce((a, b) => a + b, 0) / 
                   userPattern.completionTimes.length;
    
    return Math.round(avgTime / (1000 * 60 * 60)); // Convert to hours
  }

  getDefaultTaskTime(category) {
    const defaults = {
      'household': 1,
      'shopping': 2,
      'maintenance': 3,
      'personal': 1,
      'work': 4,
      'other': 2
    };
    return defaults[category] || 2;
  }

  getRecommendedCategories(userId, type = 'task') {
    const userPattern = this.userPatterns.get(userId);
    if (!userPattern) return [];

    const frequencies = type === 'task' ? 
      userPattern.preferredCategories : 
      userPattern.categoryFrequency;

    if (!frequencies) return [];

    return Object.entries(frequencies)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category]) => category);
  }

  getProductivityInsights(userId) {
    const userPattern = this.userPatterns.get(userId);
    if (!userPattern) return null;

    const insights = {
      averageCompletionTime: this.getPredictedTaskTime(userId),
      mostProductiveHours: this.getMostProductiveHours(userPattern.workingHours),
      preferredCategories: this.getRecommendedCategories(userId, 'task'),
      suggestions: []
    };

    // Generate suggestions based on patterns
    if (insights.mostProductiveHours.length > 0) {
      insights.suggestions.push(
        `You're most productive between ${insights.mostProductiveHours[0]}:00-${insights.mostProductiveHours[0] + 1}:00`
      );
    }

    return insights;
  }

  getMostProductiveHours(workingHours) {
    if (!workingHours) return [];

    return Object.entries(workingHours)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([hour]) => parseInt(hour));
  }

  async getSpendingPrediction(userId, category) {
    const userPattern = this.userPatterns.get(userId);
    if (!userPattern || !userPattern.spendingPatterns || !userPattern.spendingPatterns[category]) {
      return this.getDefaultSpending(category);
    }

    const amounts = userPattern.spendingPatterns[category];
    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    
    return Math.round(avgAmount * 100) / 100;
  }

  getDefaultSpending(category) {
    const defaults = {
      'groceries': 150,
      'utilities': 200,
      'entertainment': 50,
      'transportation': 100,
      'other': 75
    };
    return defaults[category] || 75;
  }

  getHealthStatus() {
    return {
      isLearningEnabled: this.isLearningEnabled,
      userPatternsCount: this.userPatterns.size,
      taskPatternsCount: this.taskPatterns.size,
      expensePatternsCount: this.expensePatterns.size
    };
  }
}

module.exports = AILearningService;
