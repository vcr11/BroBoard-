
const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    // Ensure environment variables are loaded
    require('dotenv').config();
    
    if (!process.env.OPENAI_API_KEY) {
      console.error('❌ OPENAI_API_KEY not found in environment variables');
      throw new Error('OpenAI API key is required');
    }
    
    console.log('✅ OpenAI API key configured');
    
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    this.model = 'gpt-4o-mini'; // Cost-effective model
    this.conversationHistory = new Map(); // Store conversation context
  }

  async generateResponse(userId, userInput, context, learningData = {}) {
    try {
      const conversationKey = `user_${userId}`;
      const history = this.conversationHistory.get(conversationKey) || [];
      
      // Build system prompt with learning context
      const systemPrompt = this.buildSystemPrompt(context, learningData);
      
      // Prepare messages for OpenAI
      const messages = [
        { role: 'system', content: systemPrompt },
        ...history.slice(-10), // Keep last 10 messages for context
        { role: 'user', content: userInput }
      ];

      console.log('📤 Sending request to OpenAI with:', {
        model: this.model,
        messageCount: messages.length,
        userInput: userInput.substring(0, 50) + '...'
      });

      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: messages,
        max_tokens: 800,
        temperature: 0.7,
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      });

      const aiResponse = completion.choices[0].message.content;
      
      // Update conversation history
      history.push(
        { role: 'user', content: userInput },
        { role: 'assistant', content: aiResponse }
      );
      
      // Keep only last 20 messages to manage memory
      if (history.length > 20) {
        history.splice(0, history.length - 20);
      }
      
      this.conversationHistory.set(conversationKey, history);

      return {
        content: aiResponse,
        confidence: this.calculateConfidence(completion),
        tokensUsed: completion.usage?.total_tokens || 0,
        model: this.model,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('OpenAI API error details:', {
        message: error.message,
        code: error.code,
        status: error.status,
        type: error.type,
        stack: error.stack
      });
      
      // Provide more specific error messages
      if (error.code === 'invalid_api_key') {
        throw new Error('Invalid OpenAI API key. Please check your OPENAI_API_KEY environment variable.');
      } else if (error.code === 'insufficient_quota') {
        console.warn('⚠️ OpenAI quota exceeded, using fallback response');
        return this.generateFallbackResponse(userInput, context);
      } else if (error.status === 429) {
        throw new Error('OpenAI API rate limit exceeded. Please try again later.');
      } else if (error.status === 401) {
        throw new Error('OpenAI API authentication failed. Please verify your API key.');
      } else {
        throw new Error(`OpenAI API error: ${error.message || 'Unknown error occurred'}`);
      }
    }
  }

  buildSystemPrompt(context, learningData) {
    let basePrompt = `You are an advanced AI assistant for BroBoard, a household management application. You are designed to be conversational, helpful, and adaptive to user preferences.

PERSONALITY:
- Be conversational and human-like in your responses
- Show empathy and understanding
- Learn from each interaction and adapt your communication style
- Be proactive in offering insights and suggestions
- Use emojis naturally but not excessively

CAPABILITIES:
- Task management optimization and assignment recommendations
- Expense analysis and budgeting insights
- Household coordination and conflict resolution
- Predictive analytics and pattern recognition
- Learning user preferences and adapting responses

CURRENT CONTEXT:`;

    // Add user data context
    if (context.user) {
      basePrompt += `\n- User: ${context.user.name || 'User'}`;
    }

    // Handle tasks from context (could be tasks or recentActivity.tasks)
    const tasks = context.tasks || context.recentActivity?.tasks || [];
    if (tasks.length > 0) {
      const pendingTasks = tasks.filter(t => t.status === 'pending').length;
      const completedTasks = tasks.filter(t => t.status === 'completed').length;
      basePrompt += `\n- Tasks: ${pendingTasks} pending, ${completedTasks} completed`;
    }

    // Handle expenses from context (could be recentExpenses or recentActivity.expenses)
    const expenses = context.recentExpenses || context.recentActivity?.expenses || [];
    if (expenses.length > 0) {
      const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      const categories = expenses.reduce((acc, e) => {
        const cat = e.category || 'other';
        acc[cat] = (acc[cat] || 0) + (e.amount || 0);
        return acc;
      }, {});
      
      basePrompt += `\n- Recent expenses: $${totalExpenses.toFixed(2)} across ${expenses.length} transactions`;
      basePrompt += `\n- Expense breakdown: ${Object.entries(categories).map(([cat, amt]) => `${cat}: $${amt.toFixed(2)}`).join(', ')}`;
      basePrompt += `\n- Latest expenses: ${expenses.slice(0, 3).map(e => `$${e.amount} - ${e.description || 'No description'} (${e.category || 'uncategorized'})`).join('; ')}`;
    }

    // Add learning insights
    if (learningData.interactions > 0) {
      basePrompt += `\n\nLEARNING CONTEXT:
- Previous interactions: ${learningData.interactions}
- User preferences: ${JSON.stringify(learningData.preferences || {})}
- Communication style: Adapt based on user's preferred interaction patterns`;
    }

    basePrompt += `\n\nRESPONSE GUIDELINES:
- Keep responses conversational and engaging
- Provide actionable insights when relevant
- Ask follow-up questions to better understand user needs
- Reference previous conversations when appropriate
- Be concise but thorough
- Always maintain a helpful and positive tone

Respond as if you're a knowledgeable household assistant who genuinely cares about helping optimize the user's home management.`;

    return basePrompt;
  }

  calculateConfidence(completion) {
    // Calculate confidence based on token usage and response quality
    const tokensUsed = completion.usage?.total_tokens || 0;
    const baseConfidence = 0.85;
    
    // Higher token usage often indicates more thoughtful responses
    const tokenBonus = Math.min(0.1, tokensUsed / 5000);
    
    return Math.min(0.98, baseConfidence + tokenBonus);
  }

  async analyzeUserIntent(userInput) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{
          role: 'system',
          content: `Analyze the user's intent and categorize it. Respond with ONLY a JSON object with this format:
{
  "intent": "task_management|expense_analysis|predictive_analysis|optimization|conflict_resolution|general_assistance",
  "confidence": 0.0-1.0,
  "keywords": ["key", "words", "extracted"],
  "sentiment": "positive|negative|neutral",
  "urgency": "low|medium|high"
}`
        }, {
          role: 'user',
          content: userInput
        }],
        max_tokens: 150,
        temperature: 0.1
      });

      return JSON.parse(completion.choices[0].message.content);
    } catch (error) {
      console.error('Intent analysis error:', error);
      return {
        intent: 'general_assistance',
        confidence: 0.5,
        keywords: [],
        sentiment: 'neutral',
        urgency: 'low'
      };
    }
  }

  async generatePersonalizedResponse(userId, userInput, context, learningData) {
    // First analyze intent
    const intentAnalysis = await this.analyzeUserIntent(userInput);
    
    // Generate response with intent-aware prompting
    const enhancedContext = {
      ...context,
      intent: intentAnalysis
    };

    const response = await this.generateResponse(userId, userInput, enhancedContext, learningData);
    
    return {
      ...response,
      intent: intentAnalysis,
      learningPoints: this.extractLearningPoints(userInput, intentAnalysis, response),
      suggestions: this.generateFollowUpSuggestions(intentAnalysis)
    };
  }

  extractLearningPoints(userInput, intentAnalysis, response) {
    return [{
      type: intentAnalysis.intent,
      userQuery: userInput.substring(0, 100), // Truncate for privacy
      confidence: intentAnalysis.confidence,
      sentiment: intentAnalysis.sentiment,
      urgency: intentAnalysis.urgency,
      keywords: intentAnalysis.keywords,
      responseLength: response.content.length,
      timestamp: new Date().toISOString()
    }];
  }

  generateFollowUpSuggestions(intentAnalysis) {
    const suggestions = {
      task_management: [
        "Would you like me to help optimize your current task assignments?",
        "Should I analyze your task completion patterns?",
        "Want me to suggest task prioritization strategies?"
      ],
      expense_analysis: [
        "Would you like a detailed budget breakdown?",
        "Should I identify spending optimization opportunities?",
        "Want me to predict next month's expenses?"
      ],
      predictive_analysis: [
        "Would you like forecasts for other household metrics?",
        "Should I analyze seasonal patterns in your data?",
        "Want me to set up predictive alerts?"
      ],
      optimization: [
        "Should I suggest automation opportunities?",
        "Would you like efficiency improvement recommendations?",
        "Want me to analyze workflow optimizations?"
      ],
      general_assistance: [
        "Is there a specific area you'd like to focus on?",
        "Would you like me to provide insights on any particular topic?",
        "Should I suggest ways to improve your household management?"
      ]
    };

    return suggestions[intentAnalysis.intent] || suggestions.general_assistance;
  }

  // Clear conversation history for a user
  clearUserHistory(userId) {
    this.conversationHistory.delete(`user_${userId}`);
  }

  // Get conversation statistics
  getConversationStats(userId) {
    const history = this.conversationHistory.get(`user_${userId}`) || [];
    return {
      messageCount: history.length,
      lastInteraction: history.length > 0 ? history[history.length - 1].timestamp : null,
      averageResponseLength: history
        .filter(msg => msg.role === 'assistant')
        .reduce((avg, msg, _, arr) => avg + msg.content.length / arr.length, 0)
    };
  }

  generateFallbackResponse(userInput, context) {
    const responses = {
      expense: "I'd be happy to help with your expenses! Based on your recent activity, I can see some transactions. Consider categorizing them for better tracking. Would you like me to analyze your spending patterns?",
      task: "I can help you manage your tasks! Let me suggest organizing them by priority and deadline. Would you like me to create an optimized task schedule?",
      general: "I'm here to help with your household management! I can assist with tasks, expenses, analytics, and optimization. What would you like to focus on today?"
    };

    const lowerInput = userInput.toLowerCase();
    let responseType = 'general';
    
    if (lowerInput.includes('expense') || lowerInput.includes('money') || lowerInput.includes('budget')) {
      responseType = 'expense';
    } else if (lowerInput.includes('task') || lowerInput.includes('todo') || lowerInput.includes('chore')) {
      responseType = 'task';
    }

    return {
      content: `🤖 [Fallback Mode] ${responses[responseType]}`,
      confidence: 0.7,
      tokensUsed: 0,
      model: 'fallback',
      timestamp: new Date().toISOString(),
      isFallback: true
    };
  }
}

module.exports = new OpenAIService();
