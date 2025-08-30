
const tf = require('@tensorflow/tfjs-node');

class NeuralNetworkService {
  constructor(config = {}) {
    this.models = new Map();
    this.isInitialized = false;
    this.config = config;
  }

  async initialize() {
    try {
      console.log('🧠 Initializing Neural Network Service...');
      
      // Initialize task completion prediction model
      await this.initializeTaskModel();
      
      // Initialize expense prediction model
      await this.initializeExpenseModel();
      
      this.isInitialized = true;
      console.log('✅ Neural Network Service initialized');
    } catch (error) {
      console.error('❌ Neural Network Service initialization failed:', error);
    }
  }

  async initializeTaskModel() {
    try {
      // Simple neural network for task completion prediction
      const model = tf.sequential({
        layers: [
          tf.layers.dense({ inputShape: [5], units: 10, activation: 'relu' }),
          tf.layers.dense({ units: 8, activation: 'relu' }),
          tf.layers.dense({ units: 1, activation: 'sigmoid' })
        ]
      });

      model.compile({
        optimizer: 'adam',
        loss: 'binaryCrossentropy',
        metrics: ['accuracy']
      });

      this.models.set('taskCompletion', model);
      console.log('📊 Task completion model initialized');
    } catch (error) {
      console.error('Task model initialization error:', error);
    }
  }

  async initializeExpenseModel() {
    try {
      // Neural network for expense category prediction
      const model = tf.sequential({
        layers: [
          tf.layers.dense({ inputShape: [4], units: 12, activation: 'relu' }),
          tf.layers.dense({ units: 8, activation: 'relu' }),
          tf.layers.dense({ units: 6, activation: 'softmax' }) // 6 main categories
        ]
      });

      model.compile({
        optimizer: 'adam',
        loss: 'categoricalCrossentropy',
        metrics: ['accuracy']
      });

      this.models.set('expenseCategory', model);
      console.log('💰 Expense category model initialized');
    } catch (error) {
      console.error('Expense model initialization error:', error);
    }
  }

  async predictTaskCompletion(taskData) {
    const model = this.models.get('taskCompletion');
    if (!model) {
      return { probability: 0.5, confidence: 0.1, error: 'Model not available' };
    }

    try {
      // Extract features from task data
      const features = this.extractTaskFeatures(taskData);
      const input = tf.tensor2d([features]);
      
      const prediction = model.predict(input);
      const probability = await prediction.data();
      
      input.dispose();
      prediction.dispose();

      return {
        probability: probability[0],
        confidence: 0.8,
        features: features,
        model: 'taskCompletion'
      };
    } catch (error) {
      console.error('Task completion prediction error:', error);
      return { probability: 0.5, confidence: 0.1, error: error.message };
    }
  }

  extractTaskFeatures(taskData) {
    // Extract numerical features for the model
    const now = new Date();
    const dueDate = taskData.due_date ? new Date(taskData.due_date) : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const createdDate = new Date(taskData.created_at || now);

    const features = [
      // Priority (0-2): low=0, medium=1, high=2
      taskData.priority === 'high' ? 2 : taskData.priority === 'medium' ? 1 : 0,
      
      // Days until due date (normalized)
      Math.max(0, Math.min(30, (dueDate - now) / (24 * 60 * 60 * 1000))) / 30,
      
      // Task age in days (normalized)
      Math.min(30, (now - createdDate) / (24 * 60 * 60 * 1000)) / 30,
      
      // Description length (normalized)
      Math.min(1, (taskData.description || '').length / 200),
      
      // Has assignment (0 or 1)
      taskData.assigned_to ? 1 : 0
    ];

    return features;
  }

  async predictExpenseCategory(expenseData) {
    const model = this.models.get('expenseCategory');
    if (!model) {
      return { category: 'other', confidence: 0.1, error: 'Model not available' };
    }

    try {
      const features = this.extractExpenseFeatures(expenseData);
      const input = tf.tensor2d([features]);
      
      const prediction = model.predict(input);
      const probabilities = await prediction.data();
      
      input.dispose();
      prediction.dispose();

      const categories = ['groceries', 'utilities', 'entertainment', 'transportation', 'healthcare', 'other'];
      const maxIndex = probabilities.indexOf(Math.max(...probabilities));

      return {
        category: categories[maxIndex],
        confidence: probabilities[maxIndex],
        probabilities: Object.fromEntries(
          categories.map((cat, i) => [cat, probabilities[i]])
        ),
        model: 'expenseCategory'
      };
    } catch (error) {
      console.error('Expense category prediction error:', error);
      return { category: 'other', confidence: 0.1, error: error.message };
    }
  }

  extractExpenseFeatures(expenseData) {
    const description = (expenseData.description || '').toLowerCase();
    
    const features = [
      // Amount (normalized to 0-1, max $1000)
      Math.min(1, (expenseData.amount || 0) / 1000),
      
      // Description length (normalized)
      Math.min(1, description.length / 100),
      
      // Contains food keywords (0 or 1)
      /food|grocery|restaurant|cafe|pizza|lunch|dinner/.test(description) ? 1 : 0,
      
      // Contains utility keywords (0 or 1)
      /electric|gas|water|internet|phone|utility/.test(description) ? 1 : 0
    ];

    return features;
  }

  async trainTaskModel(trainingData) {
    const model = this.models.get('taskCompletion');
    if (!model || !trainingData || trainingData.length === 0) {
      return { success: false, error: 'Model or training data not available' };
    }

    try {
      const features = trainingData.map(data => this.extractTaskFeatures(data.task));
      const labels = trainingData.map(data => data.completed ? 1 : 0);

      const xs = tf.tensor2d(features);
      const ys = tf.tensor2d(labels, [labels.length, 1]);

      const history = await model.fit(xs, ys, {
        epochs: 10,
        batchSize: 32,
        validationSplit: 0.2,
        verbose: 0
      });

      xs.dispose();
      ys.dispose();

      return {
        success: true,
        epochs: 10,
        finalLoss: history.history.loss[history.history.loss.length - 1],
        finalAccuracy: history.history.accuracy[history.history.accuracy.length - 1]
      };
    } catch (error) {
      console.error('Task model training error:', error);
      return { success: false, error: error.message };
    }
  }

  async generateInsights(userData) {
    try {
      const insights = {
        taskPatterns: await this.analyzeTaskPatterns(userData.tasks || []),
        expensePatterns: await this.analyzeExpensePatterns(userData.expenses || []),
        recommendations: [],
        confidence: 0.7
      };

      // Generate AI-powered recommendations
      insights.recommendations = this.generateRecommendations(insights);

      return insights;
    } catch (error) {
      console.error('Insights generation error:', error);
      return {
        taskPatterns: {},
        expensePatterns: {},
        recommendations: ['Unable to generate insights at this time'],
        confidence: 0.1,
        error: error.message
      };
    }
  }

  async analyzeTaskPatterns(tasks) {
    const completedTasks = tasks.filter(t => t.status === 'completed');
    const pendingTasks = tasks.filter(t => t.status === 'pending');

    return {
      completionRate: tasks.length > 0 ? completedTasks.length / tasks.length : 0,
      averageCompletionTime: this.calculateAverageCompletionTime(completedTasks),
      priorityDistribution: this.analyzePriorityDistribution(tasks),
      riskFactors: await this.identifyTaskRiskFactors(pendingTasks)
    };
  }

  async analyzeExpensePatterns(expenses) {
    const categoryTotals = {};
    expenses.forEach(expense => {
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
    });

    return {
      totalSpending: expenses.reduce((sum, exp) => sum + exp.amount, 0),
      categoryBreakdown: categoryTotals,
      averageExpense: expenses.length > 0 ? 
        expenses.reduce((sum, exp) => sum + exp.amount, 0) / expenses.length : 0,
      trendAnalysis: this.analyzeSpendingTrends(expenses)
    };
  }

  calculateAverageCompletionTime(completedTasks) {
    if (completedTasks.length === 0) return 0;

    const times = completedTasks
      .filter(task => task.completed_at && task.created_at)
      .map(task => new Date(task.completed_at) - new Date(task.created_at));

    return times.length > 0 ? 
      times.reduce((sum, time) => sum + time, 0) / times.length / (24 * 60 * 60 * 1000) : 0;
  }

  analyzePriorityDistribution(tasks) {
    const distribution = { low: 0, medium: 0, high: 0 };
    tasks.forEach(task => {
      distribution[task.priority || 'medium']++;
    });
    return distribution;
  }

  async identifyTaskRiskFactors(pendingTasks) {
    const riskFactors = [];

    pendingTasks.forEach(task => {
      if (task.due_date && new Date(task.due_date) < new Date()) {
        riskFactors.push(`Overdue task: ${task.title}`);
      }
      
      if (!task.assigned_to) {
        riskFactors.push(`Unassigned task: ${task.title}`);
      }
    });

    return riskFactors;
  }

  analyzeSpendingTrends(expenses) {
    // Simple trend analysis - could be enhanced with more sophisticated algorithms
    const last30Days = expenses.filter(exp => 
      new Date(exp.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );

    const previous30Days = expenses.filter(exp => {
      const date = new Date(exp.created_at);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
      return date >= sixtyDaysAgo && date < thirtyDaysAgo;
    });

    const currentTotal = last30Days.reduce((sum, exp) => sum + exp.amount, 0);
    const previousTotal = previous30Days.reduce((sum, exp) => sum + exp.amount, 0);

    return {
      direction: currentTotal > previousTotal ? 'increasing' : 'decreasing',
      changePercent: previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : 0,
      currentPeriodTotal: currentTotal,
      previousPeriodTotal: previousTotal
    };
  }

  generateRecommendations(insights) {
    const recommendations = [];

    // Task recommendations
    if (insights.taskPatterns.completionRate < 0.7) {
      recommendations.push('Consider breaking down large tasks into smaller, manageable subtasks');
    }

    if (insights.taskPatterns.riskFactors.length > 0) {
      recommendations.push('Focus on overdue and unassigned tasks to improve productivity');
    }

    // Expense recommendations
    if (insights.expensePatterns.trendAnalysis.direction === 'increasing') {
      recommendations.push('Your spending has increased recently. Consider reviewing your budget');
    }

    if (Object.keys(insights.expensePatterns.categoryBreakdown).length > 0) {
      const topCategory = Object.entries(insights.expensePatterns.categoryBreakdown)
        .sort(([,a], [,b]) => b - a)[0];
      recommendations.push(`Your highest spending category is ${topCategory[0]}. Look for optimization opportunities`);
    }

    return recommendations.length > 0 ? recommendations : ['Keep up the good work with your task and expense management!'];
  }

  getModelStatus() {
    return {
      initialized: this.isInitialized,
      models: Array.from(this.models.keys()),
      modelDetails: Object.fromEntries(
        Array.from(this.models.entries()).map(([name, model]) => [
          name, 
          {
            inputShape: model.inputs[0].shape,
            outputShape: model.outputs[0].shape,
            trainable: model.trainable
          }
        ])
      )
    };
  }

  async dispose() {
    for (const [name, model] of this.models) {
      model.dispose();
      console.log(`🗑️ Disposed model: ${name}`);
    }
    this.models.clear();
    this.isInitialized = false;
  }
}

module.exports = NeuralNetworkService;
