
const TaskIntelligence = require('../services/TaskIntelligence');
const ExpenseIntelligence = require('../services/ExpenseIntelligence');
const ConversationEngine = require('../services/ConversationEngine');
const PredictiveAnalytics = require('../services/PredictiveAnalytics');
const EmotionalIntelligence = require('../services/EmotionalIntelligence');

class BroBotCore {
  constructor(config = {}) {
    this.config = {
      openaiApiKey: config.openaiApiKey || process.env.OPENAI_API_KEY,
      model: config.model || 'gpt-4',
      personality: config.personality || 'helpful',
      learningMode: config.learningMode || true,
      ...config
    };

    this.services = {
      taskIntelligence: new TaskIntelligence(this.config),
      expenseIntelligence: new ExpenseIntelligence(this.config),
      conversationEngine: new ConversationEngine(this.config),
      predictiveAnalytics: new PredictiveAnalytics(this.config),
      emotionalIntelligence: new EmotionalIntelligence(this.config)
    };

    this.conversationHistory = new Map();
    this.userProfiles = new Map();
    this.isInitialized = false;
  }

  async initialize() {
    try {
      console.log('🤖 Initializing BroBot Core...');
      
      // Initialize all services
      await Promise.all([
        this.services.taskIntelligence.initialize(),
        this.services.expenseIntelligence.initialize(),
        this.services.conversationEngine.initialize(),
        this.services.predictiveAnalytics.initialize(),
        this.services.emotionalIntelligence.initialize()
      ]);

      this.isInitialized = true;
      console.log('✅ BroBot Core initialized successfully!');
      
      return {
        success: true,
        message: 'BroBot is ready to assist!',
        services: Object.keys(this.services)
      };
    } catch (error) {
      console.error('❌ BroBot initialization failed:', error);
      throw new Error(`BroBot initialization failed: ${error.message}`);
    }
  }

  // Main conversation handler
  async processMessage(userId, message, context = {}) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      // Analyze user emotional state
      const emotionalState = await this.services.emotionalIntelligence.analyzeMessage(message, userId);
      
      // Get conversation context
      const conversationContext = this.getConversationContext(userId);
      
      // Process through conversation engine
      const response = await this.services.conversationEngine.processMessage({
        userId,
        message,
        context: {
          ...context,
          emotional: emotionalState,
          conversation: conversationContext
        }
      });

      // Update conversation history
      this.updateConversationHistory(userId, message, response);

      return {
        response: response.text,
        suggestions: response.suggestions || [],
        actions: response.actions || [],
        emotionalState,
        confidence: response.confidence || 0.8
      };
    } catch (error) {
      console.error('❌ BroBot message processing failed:', error);
      return {
        response: "I'm experiencing some technical difficulties. Please try again in a moment.",
        error: true,
        confidence: 0.1
      };
    }
  }

  // Task intelligence methods
  async analyzeTask(taskData) {
    return await this.services.taskIntelligence.analyzeTask(taskData);
  }

  async suggestTaskAssignment(task, teamMembers) {
    return await this.services.taskIntelligence.suggestAssignment(task, teamMembers);
  }

  async predictTaskCompletion(taskId) {
    return await this.services.predictiveAnalytics.predictTaskCompletion(taskId);
  }

  // Expense intelligence methods
  async categorizeExpense(expenseData) {
    return await this.services.expenseIntelligence.categorizeExpense(expenseData);
  }

  async suggestExpenseSplit(expense, participants) {
    return await this.services.expenseIntelligence.suggestSplit(expense, participants);
  }

  async detectExpenseAnomalies(expenses) {
    return await this.services.expenseIntelligence.detectAnomalies(expenses);
  }

  // Predictive analytics
  async generateInsights(userId, dataType = 'all') {
    return await this.services.predictiveAnalytics.generateInsights(userId, dataType);
  }

  // Utility methods
  getConversationContext(userId) {
    return this.conversationHistory.get(userId) || [];
  }

  updateConversationHistory(userId, userMessage, botResponse) {
    const history = this.getConversationContext(userId);
    history.push(
      { role: 'user', content: userMessage, timestamp: new Date() },
      { role: 'assistant', content: botResponse.text, timestamp: new Date() }
    );
    
    // Keep only last 20 messages
    if (history.length > 20) {
      history.splice(0, history.length - 20);
    }
    
    this.conversationHistory.set(userId, history);
  }

  // Health check
  getStatus() {
    return {
      initialized: this.isInitialized,
      services: Object.keys(this.services).reduce((status, serviceName) => {
        status[serviceName] = this.services[serviceName].isHealthy || true;
        return status;
      }, {}),
      conversations: this.conversationHistory.size,
      uptime: process.uptime()
    };
  }
}

module.exports = BroBotCore;
