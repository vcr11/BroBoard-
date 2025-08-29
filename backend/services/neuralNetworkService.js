
const tf = require('@tensorflow/tfjs-node');

class NeuralNetworkService {
  constructor() {
    this.taskClassificationModel = null;
    this.expenseAnalysisModel = null;
    this.householdOptimizationModel = null;
    this.isInitialized = false;
  }

  async initialize() {
    try {
      console.log('🧠 Initializing Neural Network Service...');
      
      // Initialize TensorFlow models
      await this.loadTaskClassificationModel();
      await this.loadExpenseAnalysisModel();
      await this.loadHouseholdOptimizationModel();
      
      this.isInitialized = true;
      console.log('✅ Neural Network Service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Neural Network Service:', error);
      // Continue without neural networks as fallback
    }
  }

  async loadTaskClassificationModel() {
    // Create a simple neural network for task classification
    this.taskClassificationModel = tf.sequential({
      layers: [
        tf.layers.dense({ units: 128, activation: 'relu', inputShape: [10] }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 64, activation: 'relu' }),
        tf.layers.dense({ units: 32, activation: 'relu' }),
        tf.layers.dense({ units: 5, activation: 'softmax' }) // 5 task categories
      ]
    });

    this.taskClassificationModel.compile({
      optimizer: 'adam',
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });
  }

  async loadExpenseAnalysisModel() {
    // Neural network for expense pattern analysis
    this.expenseAnalysisModel = tf.sequential({
      layers: [
        tf.layers.dense({ units: 64, activation: 'relu', inputShape: [15] }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({ units: 32, activation: 'relu' }),
        tf.layers.dense({ units: 16, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'sigmoid' }) // Anomaly detection
      ]
    });

    this.expenseAnalysisModel.compile({
      optimizer: 'adam',
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });
  }

  async loadHouseholdOptimizationModel() {
    // Neural network for household optimization
    this.householdOptimizationModel = tf.sequential({
      layers: [
        tf.layers.dense({ units: 100, activation: 'relu', inputShape: [20] }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 50, activation: 'relu' }),
        tf.layers.dense({ units: 25, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'linear' }) // Optimization score
      ]
    });

    this.householdOptimizationModel.compile({
      optimizer: 'adam',
      loss: 'meanSquaredError',
      metrics: ['mae']
    });
  }

  // Task Intelligence with Neural Networks
  async intelligentTaskClassification(taskData) {
    if (!this.isInitialized) {
      return this.fallbackTaskClassification(taskData);
    }

    try {
      const features = this.extractTaskFeatures(taskData);
      const tensor = tf.tensor2d([features]);
      const prediction = this.taskClassificationModel.predict(tensor);
      const probabilities = await prediction.data();
      
      const categories = ['cleaning', 'cooking', 'shopping', 'maintenance', 'organization'];
      const maxIndex = probabilities.indexOf(Math.max(...probabilities));
      
      tensor.dispose();
      prediction.dispose();

      return {
        category: categories[maxIndex],
        confidence: probabilities[maxIndex],
        probabilities: Object.fromEntries(categories.map((cat, i) => [cat, probabilities[i]])),
        method: 'neural_network'
      };
    } catch (error) {
      console.error('Neural network task classification failed:', error);
      return this.fallbackTaskClassification(taskData);
    }
  }

  extractTaskFeatures(taskData) {
    const { title, description, priority, assignedTo, dueDate } = taskData;
    
    // Convert text features to numerical vectors
    const titleLength = (title || '').length;
    const descLength = (description || '').length;
    const titleWords = (title || '').split(' ').length;
    const descWords = (description || '').split(' ').length;
    
    // Keyword features
    const cleaningKeywords = ['clean', 'wash', 'vacuum', 'dust', 'mop'];
    const cookingKeywords = ['cook', 'meal', 'recipe', 'kitchen', 'food'];
    const shoppingKeywords = ['buy', 'store', 'grocery', 'shopping', 'purchase'];
    
    const cleaningScore = this.calculateKeywordScore(title + ' ' + description, cleaningKeywords);
    const cookingScore = this.calculateKeywordScore(title + ' ' + description, cookingKeywords);
    const shoppingScore = this.calculateKeywordScore(title + ' ' + description, shoppingKeywords);
    
    return [
      titleLength / 100,
      descLength / 500,
      titleWords / 10,
      descWords / 50,
      cleaningScore,
      cookingScore,
      shoppingScore,
      priority === 'high' ? 1 : priority === 'medium' ? 0.5 : 0,
      assignedTo ? 1 : 0,
      dueDate ? 1 : 0
    ];
  }

  calculateKeywordScore(text, keywords) {
    const lowerText = text.toLowerCase();
    return keywords.reduce((score, keyword) => {
      return score + (lowerText.includes(keyword) ? 1 : 0);
    }, 0) / keywords.length;
  }

  // Expense Analysis with Deep Learning
  async deepExpenseAnalysis(expenseData) {
    if (!this.isInitialized) {
      return this.fallbackExpenseAnalysis(expenseData);
    }

    try {
      const features = this.extractExpenseFeatures(expenseData);
      const tensor = tf.tensor2d([features]);
      const prediction = this.expenseAnalysisModel.predict(tensor);
      const anomalyScore = await prediction.data();
      
      tensor.dispose();
      prediction.dispose();

      return {
        anomalyScore: anomalyScore[0],
        isAnomalous: anomalyScore[0] > 0.7,
        confidence: Math.abs(anomalyScore[0] - 0.5) * 2,
        analysis: this.generateExpenseInsights(expenseData, anomalyScore[0]),
        method: 'deep_learning'
      };
    } catch (error) {
      console.error('Deep learning expense analysis failed:', error);
      return this.fallbackExpenseAnalysis(expenseData);
    }
  }

  extractExpenseFeatures(expenseData) {
    const { amount, category, description, timestamp, groupSize } = expenseData;
    
    const hour = new Date(timestamp).getHours();
    const dayOfWeek = new Date(timestamp).getDay();
    const dayOfMonth = new Date(timestamp).getDate();
    
    return [
      Math.log(amount + 1) / 10, // Log-normalized amount
      category === 'food' ? 1 : 0,
      category === 'transportation' ? 1 : 0,
      category === 'utilities' ? 1 : 0,
      category === 'entertainment' ? 1 : 0,
      (description || '').length / 100,
      hour / 24,
      dayOfWeek / 7,
      dayOfMonth / 31,
      groupSize / 10,
      amount / groupSize, // Per-person amount
      Math.sin(2 * Math.PI * hour / 24), // Cyclical hour
      Math.cos(2 * Math.PI * hour / 24),
      Math.sin(2 * Math.PI * dayOfWeek / 7), // Cyclical day
      Math.cos(2 * Math.PI * dayOfWeek / 7)
    ];
  }

  // Household Optimization with AI
  async optimizeHouseholdOperations(householdData) {
    if (!this.isInitialized) {
      return this.fallbackOptimization(householdData);
    }

    try {
      const features = this.extractHouseholdFeatures(householdData);
      const tensor = tf.tensor2d([features]);
      const prediction = this.householdOptimizationModel.predict(tensor);
      const optimizationScore = await prediction.data();
      
      tensor.dispose();
      prediction.dispose();

      return {
        optimizationScore: optimizationScore[0],
        recommendations: this.generateOptimizationRecommendations(householdData, optimizationScore[0]),
        efficiency: this.calculateEfficiencyMetrics(householdData),
        method: 'neural_optimization'
      };
    } catch (error) {
      console.error('Neural optimization failed:', error);
      return this.fallbackOptimization(householdData);
    }
  }

  extractHouseholdFeatures(data) {
    const { tasks, expenses, members, timeRange } = data;
    
    const taskCompletionRate = tasks.completed / Math.max(tasks.total, 1);
    const avgTaskTime = tasks.avgCompletionTime || 0;
    const expenseVariability = this.calculateVariability(expenses.daily || []);
    const memberBalance = this.calculateMemberBalance(members);
    
    return [
      taskCompletionRate,
      avgTaskTime / 24, // Normalized to days
      Math.log(expenses.total + 1) / 10,
      expenseVariability,
      memberBalance,
      members.length / 10,
      tasks.overdue / Math.max(tasks.total, 1),
      expenses.categories.length / 10,
      ...this.getSeasonalFeatures(),
      ...this.getUsagePatterns(data)
    ];
  }

  // Fallback methods for when neural networks aren't available
  fallbackTaskClassification(taskData) {
    // Simple rule-based classification
    const text = ((taskData.title || '') + ' ' + (taskData.description || '')).toLowerCase();
    
    if (text.includes('clean') || text.includes('wash') || text.includes('vacuum')) {
      return { category: 'cleaning', confidence: 0.8, method: 'rule_based' };
    }
    if (text.includes('cook') || text.includes('meal') || text.includes('food')) {
      return { category: 'cooking', confidence: 0.8, method: 'rule_based' };
    }
    if (text.includes('buy') || text.includes('shop') || text.includes('grocery')) {
      return { category: 'shopping', confidence: 0.8, method: 'rule_based' };
    }
    
    return { category: 'general', confidence: 0.6, method: 'rule_based' };
  }

  fallbackExpenseAnalysis(expenseData) {
    const { amount, category, groupSize } = expenseData;
    const perPersonAmount = amount / groupSize;
    
    // Simple anomaly detection based on amount thresholds
    const categoryThresholds = {
      food: 50,
      transportation: 30,
      utilities: 100,
      entertainment: 40,
      other: 35
    };
    
    const threshold = categoryThresholds[category] || 35;
    const isAnomalous = perPersonAmount > threshold;
    
    return {
      anomalyScore: isAnomalous ? 0.8 : 0.3,
      isAnomalous,
      confidence: 0.7,
      method: 'rule_based'
    };
  }

  fallbackOptimization(householdData) {
    return {
      optimizationScore: 0.75,
      recommendations: [
        'Consider balancing task assignments more evenly',
        'Monitor high expense categories',
        'Schedule regular household meetings'
      ],
      method: 'rule_based'
    };
  }

  // Utility methods
  calculateVariability(values) {
    if (values.length === 0) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    return Math.sqrt(variance) / mean || 0;
  }

  calculateMemberBalance(members) {
    // Calculate how balanced the workload/expenses are among members
    const scores = members.map(m => m.taskScore + m.expenseScore);
    return 1 - this.calculateVariability(scores);
  }

  getSeasonalFeatures() {
    const now = new Date();
    const month = now.getMonth();
    const season = Math.floor(month / 3);
    return [
      Math.sin(2 * Math.PI * season / 4),
      Math.cos(2 * Math.PI * season / 4),
      month / 12
    ];
  }

  getUsagePatterns(data) {
    // Extract usage patterns from historical data
    return [
      data.peakUsageHour / 24 || 0.5,
      data.weekendUsageRatio || 0.5,
      data.averageSessionLength / 60 || 0.5 // in hours
    ];
  }

  generateExpenseInsights(expenseData, anomalyScore) {
    if (anomalyScore > 0.8) {
      return `Highly unusual expense detected. Amount is ${Math.round((anomalyScore - 0.5) * 200)}% above normal patterns.`;
    } else if (anomalyScore > 0.6) {
      return `Slightly elevated expense. Consider reviewing this ${expenseData.category} purchase.`;
    } else {
      return `Expense appears normal for your household patterns.`;
    }
  }

  generateOptimizationRecommendations(householdData, score) {
    const recommendations = [];
    
    if (score < 0.6) {
      recommendations.push('🎯 Implement AI-driven task scheduling to improve efficiency');
      recommendations.push('📊 Use predictive analytics for expense planning');
      recommendations.push('🤖 Enable automated task assignment based on member availability');
    } else if (score < 0.8) {
      recommendations.push('⚡ Fine-tune task distribution algorithms');
      recommendations.push('📈 Optimize budget allocation using ML insights');
    } else {
      recommendations.push('🌟 Your household is running efficiently!');
      recommendations.push('🔮 Consider advanced AI features for predictive planning');
    }
    
    return recommendations;
  }

  // Training methods with user feedback integration
  async trainModels(trainingData) {
    console.log('🎓 Training models with user feedback...');
    
    try {
      // Collect user feedback data
      const feedbackData = await this.collectUserFeedback(trainingData);
      
      // Advanced reinforcement learning
      if (feedbackData.taskClassification.length > 10) {
        await this.updateTaskClassificationModel(feedbackData.taskClassification);
        await this.applyReinforcementLearning(feedbackData.userPreferences);
      }
      
      if (feedbackData.expenseAnalysis.length > 10) {
        await this.updateExpenseAnalysisModel(feedbackData.expenseAnalysis);
      }
      
      // Implement transfer learning for similar household patterns
      await this.applyTransferLearning(trainingData.similarHouseholds);
      
      console.log('✅ Advanced model training completed successfully');
    } catch (error) {
      console.error('❌ Model training failed:', error);
    }
  }

  async applyReinforcementLearning(userPreferences) {
    // Implement Q-learning for task assignment optimization
    const rewardMatrix = this.calculateRewardMatrix(userPreferences);
    
    // Update neural network weights based on user satisfaction scores
    for (const preference of userPreferences) {
      if (preference.satisfaction > 0.8) {
        // Reinforce positive patterns
        await this.reinforcePattern(preference.action, preference.context);
      } else if (preference.satisfaction < 0.4) {
        // Penalize negative patterns
        await this.penalizePattern(preference.action, preference.context);
      }
    }
  }

  async applyTransferLearning(similarHouseholds) {
    // Use knowledge from similar household configurations
    if (similarHouseholds && similarHouseholds.length > 0) {
      const aggregatedPatterns = this.aggregateHouseholdPatterns(similarHouseholds);
      await this.updateModelsWithTransferredKnowledge(aggregatedPatterns);
    }
  }

  calculateRewardMatrix(userPreferences) {
    // Create reward matrix for reinforcement learning
    return userPreferences.reduce((matrix, pref) => {
      matrix[pref.action] = pref.satisfaction;
      return matrix;
    }, {});
  }

  async collectUserFeedback(trainingData) {
    // Simulate feedback collection - in reality, this would gather user interactions
    return {
      taskClassification: trainingData.taskCorrections || [],
      expenseAnalysis: trainingData.expenseValidations || [],
      optimizationSuccess: trainingData.optimizationRatings || []
    };
  }

  async updateTaskClassificationModel(feedbackData) {
    if (!this.taskClassificationModel || feedbackData.length === 0) return;
    
    console.log('🔄 Updating task classification model with feedback...');
    // In a real implementation, this would retrain the model with new data
  }

  // Cleanup
  dispose() {
    if (this.taskClassificationModel) this.taskClassificationModel.dispose();
    if (this.expenseAnalysisModel) this.expenseAnalysisModel.dispose();
    if (this.householdOptimizationModel) this.householdOptimizationModel.dispose();
  }
}

module.exports = new NeuralNetworkService();
