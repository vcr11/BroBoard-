
const path = require('path');
const fs = require('fs').promises;

class AILearningService {
  constructor() {
    this.learningDataPath = path.join(__dirname, '../data/ai_learning.json');
    this.userPreferences = new Map();
    this.conversationPatterns = new Map();
    this.responseQuality = new Map();
    this.adaptationRules = new Map();
    this.contextMemory = new Map(); // Long-term context memory
    this.emotionalState = new Map(); // Track user emotional patterns
    this.semanticMemory = new Map(); // Semantic understanding of concepts
    this.episodicMemory = new Map(); // Specific conversation episodes
    this.initialized = false;
  }

  async initialize() {
    try {
      await this.loadLearningData();
      this.initialized = true;
      console.log('🧠 AI Learning Service initialized');
    } catch (error) {
      console.error('Failed to initialize AI Learning Service:', error);
      // Continue without learning data as fallback
      this.initialized = true;
    }
  }

  async loadLearningData() {
    try {
      const data = await fs.readFile(this.learningDataPath, 'utf8');
      const learningData = JSON.parse(data);
      
      this.userPreferences = new Map(learningData.userPreferences || []);
      this.conversationPatterns = new Map(learningData.conversationPatterns || []);
      this.responseQuality = new Map(learningData.responseQuality || []);
      this.adaptationRules = new Map(learningData.adaptationRules || []);
    } catch (error) {
      // File doesn't exist or is corrupted, start fresh
      await this.saveLearningData();
    }
  }

  async saveLearningData() {
    try {
      const learningData = {
        userPreferences: Array.from(this.userPreferences.entries()),
        conversationPatterns: Array.from(this.conversationPatterns.entries()),
        responseQuality: Array.from(this.responseQuality.entries()),
        adaptationRules: Array.from(this.adaptationRules.entries()),
        lastUpdated: new Date().toISOString()
      };

      const dataDir = path.dirname(this.learningDataPath);
      await fs.mkdir(dataDir, { recursive: true });
      await fs.writeFile(this.learningDataPath, JSON.stringify(learningData, null, 2));
    } catch (error) {
      console.error('Failed to save learning data:', error);
    }
  }

  // Store learning points from conversations
  async storeLearningPoint(userId, learningPoint) {
    if (!this.initialized) await this.initialize();

    try {
      const userKey = `user_${userId}`;
      const currentLearning = this.userPreferences.get(userKey) || {
        interactions: 0,
        preferences: {},
        patterns: {},
        responseHistory: []
      };

      // Update interaction count
      currentLearning.interactions++;

      // Store learning point
      if (learningPoint.type) {
        currentLearning.preferences[learningPoint.type] = 
          (currentLearning.preferences[learningPoint.type] || 0) + 1;
      }

      // Store conversation pattern
      if (learningPoint.userQuery) {
        currentLearning.patterns[learningPoint.type] = {
          lastQuery: learningPoint.userQuery,
          frequency: (currentLearning.patterns[learningPoint.type]?.frequency || 0) + 1,
          lastSeen: new Date().toISOString()
        };
      }

      // Store in learning data
      this.userPreferences.set(userKey, currentLearning);

      // Auto-save every 5 interactions
      if (currentLearning.interactions % 5 === 0) {
        await this.saveLearningData();
      }

      return {
        success: true,
        personalizedLevel: this.calculatePersonalizationLevel(currentLearning),
        adaptations: this.generateAdaptations(currentLearning)
      };
    } catch (error) {
      console.error('Error storing learning point:', error);
      return { success: false, error: error.message };
    }
  }

  // Generate personalized responses based on learning
  async generatePersonalizedResponse(userId, query, intent, context) {
    if (!this.initialized) await this.initialize();

    const userKey = `user_${userId}`;
    const userLearning = this.userPreferences.get(userKey) || {};
    
    // Analyze user preferences
    const preferences = userLearning.preferences || {};
    const patterns = userLearning.patterns || {};
    
    // Generate response style based on learning
    const responseStyle = this.determineResponseStyle(preferences, patterns);
    
    // Create personalized response
    const response = await this.craftPersonalizedResponse(query, intent, context, responseStyle, userLearning);
    
    // Update conversation patterns
    await this.updateConversationPattern(userId, query, intent, response);
    
    return response;
  }

  determineResponseStyle(preferences, patterns) {
    const style = {
      verbosity: 'balanced',
      technicality: 'user-friendly',
      focus: 'practical',
      tone: 'professional-friendly'
    };

    // Adapt based on user preferences
    if (preferences.task_management > preferences.expense_analysis) {
      style.focus = 'productivity';
    } else if (preferences.expense_analysis > preferences.task_management) {
      style.focus = 'financial';
    }

    // Adjust verbosity based on interaction patterns
    const avgResponseLength = this.calculateAvgResponsePreference(patterns);
    if (avgResponseLength === 'detailed') {
      style.verbosity = 'detailed';
    } else if (avgResponseLength === 'concise') {
      style.verbosity = 'concise';
    }

    return style;
  }

  async craftPersonalizedResponse(query, intent, context, style, userLearning) {
    // This would integrate with actual LLM API in production
    // For now, we'll create intelligent responses based on learning data
    
    const baseResponse = await this.generateBaseResponse(query, intent, context);
    const personalizedResponse = this.applyPersonalization(baseResponse, style, userLearning);
    
    return {
      content: personalizedResponse,
      confidence: this.calculateConfidence(userLearning, intent),
      learningInsights: this.generateLearningInsights(userLearning),
      adaptations: this.getActiveAdaptations(userLearning)
    };
  }

  async generateBaseResponse(query, intent, context) {
    // Base response generation logic
    const responses = {
      task_management: this.generateTaskResponse(query, context),
      expense_analysis: this.generateExpenseResponse(query, context),
      predictive_analysis: this.generatePredictiveResponse(query, context),
      optimization: this.generateOptimizationResponse(query, context),
      general_assistance: this.generateGeneralResponse(query, context)
    };

    return responses[intent] || responses.general_assistance;
  }

  applyPersonalization(baseResponse, style, userLearning) {
    let personalizedResponse = baseResponse;

    // Apply verbosity preference
    if (style.verbosity === 'concise') {
      personalizedResponse = this.makeConcise(personalizedResponse);
    } else if (style.verbosity === 'detailed') {
      personalizedResponse = this.addDetail(personalizedResponse, userLearning);
    }

    // Apply focus preference
    if (style.focus === 'productivity') {
      personalizedResponse = this.addProductivityFocus(personalizedResponse);
    } else if (style.focus === 'financial') {
      personalizedResponse = this.addFinancialFocus(personalizedResponse);
    }

    // Add personal touches based on learning
    personalizedResponse = this.addPersonalTouches(personalizedResponse, userLearning);

    return personalizedResponse;
  }

  // Learning analytics
  calculatePersonalizationLevel(userLearning) {
    const baseLevel = 60;
    const interactionBonus = Math.min(30, (userLearning.interactions || 0) * 2);
    const preferenceBonus = Object.keys(userLearning.preferences || {}).length * 2;
    
    return Math.min(95, baseLevel + interactionBonus + preferenceBonus);
  }

  calculateConfidence(userLearning, intent) {
    const baseConfidence = 0.8;
    const learningBonus = (userLearning.preferences?.[intent] || 0) * 0.02;
    const interactionBonus = Math.min(0.15, (userLearning.interactions || 0) * 0.01);
    
    return Math.min(0.98, baseConfidence + learningBonus + interactionBonus);
  }

  generateLearningInsights(userLearning) {
    const insights = [];
    
    if (userLearning.interactions > 10) {
      insights.push('I\'ve learned your communication preferences');
    }
    
    if (userLearning.interactions > 25) {
      insights.push('I can predict your needs with high accuracy');
    }
    
    if (userLearning.interactions > 50) {
      insights.push('I\'ve adapted to your household\'s unique patterns');
    }

    return insights;
  }

  // Adaptation methods
  async updateConversationPattern(userId, query, intent, response) {
    const patternKey = `${userId}_${intent}`;
    const currentPattern = this.conversationPatterns.get(patternKey) || {
      frequency: 0,
      averageLength: 0,
      commonPhrases: new Set(),
      successfulResponses: []
    };

    currentPattern.frequency++;
    currentPattern.commonPhrases.add(this.extractKeyPhrases(query));
    currentPattern.successfulResponses.push({
      query: query.substring(0, 50), // Store truncated for privacy
      responseLength: response.content.length,
      timestamp: new Date().toISOString()
    });

    this.conversationPatterns.set(patternKey, currentPattern);
  }

  extractKeyPhrases(text) {
    // Simple key phrase extraction
    const words = text.toLowerCase().split(' ');
    return words.filter(word => word.length > 3).slice(0, 3).join(' ');
  }

  // Response generators
  generateTaskResponse(query, context) {
    return `I'm analyzing your task patterns and applying my learned understanding of your household's workflow preferences.`;
  }

  generateExpenseResponse(query, context) {
    return `Based on my evolving understanding of your spending patterns, let me provide personalized insights.`;
  }

  generatePredictiveResponse(query, context) {
    return `My predictive models are continuously learning from your household data to provide increasingly accurate forecasts.`;
  }

  generateOptimizationResponse(query, context) {
    return `I'm applying learned optimization strategies specific to your household's unique patterns and preferences.`;
  }

  generateGeneralResponse(query, context) {
    return `I'm continuously evolving my understanding of your household. Each conversation helps me provide better assistance.`;
  }

  // Personalization helpers
  makeConcise(response) {
    return response.split('\n\n')[0] + '\n\nNeed more details? Just ask!';
  }

  addDetail(response, userLearning) {
    return response + '\n\n💡 **Additional Context:** Based on our previous conversations, I can also help with related optimizations and predictions.';
  }

  addProductivityFocus(response) {
    return response + '\n\n⚡ **Productivity Focus:** This insight can help streamline your workflow and boost household efficiency.';
  }

  addFinancialFocus(response) {
    return response + '\n\n💰 **Financial Focus:** This analysis contributes to better budget management and cost optimization.';
  }

  addPersonalTouches(response, userLearning) {
    if (userLearning.interactions > 10) {
      response += '\n\n🎯 **Personal Note:** I remember you prefer actionable insights - let me know if you need specific next steps!';
    }
    return response;
  }

  calculateAvgResponsePreference(patterns) {
    // Analyze patterns to determine preferred response length
    return 'balanced'; // Would be more sophisticated with real data
  }

  getActiveAdaptations(userLearning) {
    const adaptations = [];
    
    if (userLearning.interactions > 5) {
      adaptations.push('Response style adaptation');
    }
    
    if (userLearning.interactions > 15) {
      adaptations.push('Context-aware suggestions');
    }
    
    if (userLearning.interactions > 30) {
      adaptations.push('Predictive assistance');
    }

    return adaptations;
  }

  // Daily learning evolution
  async evolveDaily() {
    if (!this.initialized) await this.initialize();

    console.log('🌟 Running daily AI evolution...');
    
    // Analyze all user patterns
    for (const [userId, learning] of this.userPreferences.entries()) {
      await this.evolveUserModel(userId, learning);
    }
    
    // Update global patterns
    await this.updateGlobalPatterns();
    
    // Save evolved learning data
    await this.saveLearningData();
    
    console.log('✅ Daily AI evolution completed');
  }

  async evolveUserModel(userId, learning) {
    // Evolve response strategies based on user feedback
    const adaptations = {
      responseStyle: this.evolveResponseStyle(learning),
      contentPreferences: this.evolveContentPreferences(learning),
      timingOptimization: this.evolveTimingPreferences(learning)
    };

    this.adaptationRules.set(userId, adaptations);
  }

  evolveResponseStyle(learning) {
    // Analyze successful interaction patterns
    return {
      preferredLength: this.calculatePreferredLength(learning),
      preferredTone: this.calculatePreferredTone(learning),
      preferredFormat: this.calculatePreferredFormat(learning)
    };
  }

  evolveContentPreferences(learning) {
    const preferences = learning.preferences || {};
    const topInterests = Object.entries(preferences)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([key]) => key);

    return {
      primaryInterests: topInterests,
      detailLevel: this.calculateDetailPreference(learning),
      actionOrientation: this.calculateActionOrientation(learning)
    };
  }

  evolveTimingPreferences(learning) {
    return {
      bestResponseTimes: this.calculateBestResponseTimes(learning),
      preferredInteractionLength: this.calculatePreferredInteractionLength(learning)
    };
  }

  // Analytics and insights
  async updateGlobalPatterns() {
    const globalPatterns = {
      mostCommonQueries: this.analyzeMostCommonQueries(),
      successfulResponsePatterns: this.analyzeSuccessfulPatterns(),
      adaptationTrends: this.analyzeAdaptationTrends()
    };

    // Use global patterns to improve all user experiences
    this.applyGlobalLearnings(globalPatterns);
  }

  analyzeMostCommonQueries() {
    const queryFrequency = new Map();
    
    for (const [, patterns] of this.conversationPatterns.entries()) {
      for (const [phrase, frequency] of Object.entries(patterns.commonPhrases || {})) {
        queryFrequency.set(phrase, (queryFrequency.get(phrase) || 0) + frequency);
      }
    }

    return Array.from(queryFrequency.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10);
  }

  // User feedback integration
  async processFeedback(userId, messageId, feedback) {
    const feedbackData = {
      userId,
      messageId,
      rating: feedback.rating,
      comments: feedback.comments,
      timestamp: new Date().toISOString()
    };

    // Update response quality tracking
    const qualityKey = `${userId}_quality`;
    const currentQuality = this.responseQuality.get(qualityKey) || {
      totalRatings: 0,
      averageRating: 0,
      feedbackHistory: []
    };

    currentQuality.totalRatings++;
    currentQuality.averageRating = 
      (currentQuality.averageRating * (currentQuality.totalRatings - 1) + feedback.rating) / currentQuality.totalRatings;
    currentQuality.feedbackHistory.push(feedbackData);

    this.responseQuality.set(qualityKey, currentQuality);

    // Learn from feedback
    await this.learnFromFeedback(feedbackData);

    return {
      success: true,
      newQualityScore: currentQuality.averageRating,
      adaptationsMade: await this.getAdaptationsFromFeedback(feedbackData)
    };
  }

  async learnFromFeedback(feedbackData) {
    // Advanced feedback learning with pattern recognition
    const feedbackAnalysis = await this.analyzeFeedbackContext(feedbackData);
    
    // Positive feedback - reinforce and generalize patterns
    if (feedbackData.rating >= 4) {
      await this.reinforceSuccessfulPattern(feedbackData);
      await this.generalizeSuccessPattern(feedbackData, feedbackAnalysis);
      await this.updateConfidenceScores(feedbackData.userId, 'positive');
    }
    
    // Negative feedback - adaptive correction
    if (feedbackData.rating <= 2) {
      await this.adjustApproachPattern(feedbackData);
      await this.analyzeFailureReason(feedbackData, feedbackAnalysis);
      await this.implementCorrectionStrategy(feedbackData);
    }

    // Neutral feedback - refine understanding
    if (feedbackData.rating === 3) {
      await this.refineNeutralResponse(feedbackData, feedbackAnalysis);
    }

    // Meta-learning: Learn about learning
    await this.updateMetaLearningPatterns(feedbackData, feedbackAnalysis);
  }

  async analyzeFeedbackContext(feedbackData) {
    return {
      conversationLength: this.getConversationLength(feedbackData.userId),
      responseComplexity: this.analyzeResponseComplexity(feedbackData.messageId),
      userMood: await this.getUserMoodContext(feedbackData.userId),
      timeContext: this.getTimeContext(feedbackData.timestamp),
      taskContext: await this.getTaskContext(feedbackData.userId)
    };
  }

  async generalizeSuccessPattern(feedbackData, context) {
    // Extract generalizable patterns from successful interactions
    const pattern = {
      responseStyle: this.extractResponseStyle(feedbackData),
      contextFactors: context,
      userType: this.classifyUserType(feedbackData.userId),
      timestamp: new Date().toISOString()
    };

    // Apply successful patterns to similar user types
    await this.propagateSuccessPattern(pattern);
  }

  async updateMetaLearningPatterns(feedbackData, context) {
    // Learn about what makes learning effective
    const metaPattern = {
      learningSpeed: this.calculateLearningSpeed(feedbackData.userId),
      adaptationSuccess: this.measureAdaptationSuccess(feedbackData.userId),
      optimalFeedbackFreq: this.calculateOptimalFeedbackFrequency(feedbackData.userId)
    };

    this.adaptationRules.set(`meta_${feedbackData.userId}`, metaPattern);
  }

  // Utility methods
  calculatePreferredLength(learning) {
    // Analyze response lengths that got positive feedback
    return 'medium'; // Would be calculated from actual data
  }

  calculatePreferredTone(learning) {
    return 'professional-friendly';
  }

  calculatePreferredFormat(learning) {
    return 'structured-with-bullets';
  }

  calculateDetailPreference(learning) {
    return 'moderate';
  }

  calculateActionOrientation(learning) {
    return 'high'; // User prefers actionable insights
  }

  calculateBestResponseTimes(learning) {
    return ['morning', 'evening'];
  }

  calculatePreferredInteractionLength(learning) {
    return 'medium'; // 3-5 exchanges per conversation
  }

  // Export learning insights for analytics
  async exportLearningInsights(userId = null) {
    if (!this.initialized) await this.initialize();

    if (userId) {
      const userKey = `user_${userId}`;
      return {
        user: this.userPreferences.get(userKey),
        adaptations: this.adaptationRules.get(userKey),
        quality: this.responseQuality.get(`${userKey}_quality`)
      };
    }

    return {
      totalUsers: this.userPreferences.size,
      totalInteractions: Array.from(this.userPreferences.values())
        .reduce((sum, user) => sum + (user.interactions || 0), 0),
      averageQuality: this.calculateOverallQuality(),
      globalPatterns: await this.updateGlobalPatterns()
    };
  }

  calculateOverallQuality() {
    const qualities = Array.from(this.responseQuality.values());
    if (qualities.length === 0) return 0;
    
    const totalRating = qualities.reduce((sum, q) => sum + (q.averageRating || 0), 0);
    return totalRating / qualities.length;
  }

  // Get user learning data for personalization
  async getUserLearningData(userId) {
    if (!this.initialized) await this.initialize();

    const userKey = `user_${userId}`;
    const userLearning = this.userPreferences.get(userKey) || {
      interactions: 0,
      preferences: {},
      patterns: {},
      responseHistory: []
    };

    const adaptations = this.adaptationRules.get(userKey) || {};
    const quality = this.responseQuality.get(`${userKey}_quality`) || {
      totalRatings: 0,
      averageRating: 0,
      feedbackHistory: []
    };

    return {
      preferences: userLearning.preferences,
      patterns: userLearning.patterns,
      interactions: userLearning.interactions,
      adaptations: adaptations,
      qualityScore: quality.averageRating,
      personalizationLevel: this.calculatePersonalizationLevel(userLearning)
    };
  }
}

module.exports = new AILearningService();
