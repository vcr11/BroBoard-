
const OpenAIService = require('./openaiService');

class LLMAgentService {
  constructor(config = {}) {
    this.openaiService = new OpenAIService(config);
    this.agents = new Map();
    this.conversationHistory = new Map();
    this.setupAgents();
  }

  setupAgents() {
    // Task Management Agent
    this.agents.set('taskAgent', {
      name: 'Task Manager',
      role: 'task_management',
      systemPrompt: `You are a helpful task management assistant. Help users create, organize, and track tasks efficiently. 
                     Suggest priorities, deadlines, and task breakdowns. Be concise and actionable.`,
      specialties: ['task_creation', 'priority_setting', 'deadline_management', 'task_breakdown']
    });

    // Expense Management Agent
    this.agents.set('expenseAgent', {
      name: 'Expense Tracker',
      role: 'expense_management',
      systemPrompt: `You are a smart expense management assistant. Help users track expenses, categorize spending, 
                     and provide budget insights. Focus on practical financial advice.`,
      specialties: ['expense_categorization', 'budget_analysis', 'spending_insights', 'cost_optimization']
    });

    // Household Assistant Agent
    this.agents.set('householdAgent', {
      name: 'Household Helper',
      role: 'household_management',
      systemPrompt: `You are a knowledgeable household management assistant. Help with chores, maintenance schedules, 
                     organization tips, and general household advice. Be practical and family-friendly.`,
      specialties: ['chore_scheduling', 'maintenance_reminders', 'organization_tips', 'household_advice']
    });

    // General Assistant Agent
    this.agents.set('generalAgent', {
      name: 'BroBot',
      role: 'general_assistant',
      systemPrompt: `You are BroBot, a friendly and helpful AI assistant for household and team collaboration. 
                     Provide clear, concise, and actionable advice. Be encouraging and supportive.`,
      specialties: ['general_help', 'coordination', 'reminders', 'motivation']
    });
  }

  async processMessage(userId, message, context = {}) {
    try {
      // Determine which agent to use
      const agentId = this.selectAgent(message, context);
      const agent = this.agents.get(agentId);

      // Get conversation history
      const history = this.getConversationHistory(userId, agentId);

      // Build prompt with context
      const prompt = this.buildPrompt(message, context, agent, history);

      // Get response from OpenAI
      const response = await this.openaiService.generateResponse(prompt, {
        systemPrompt: agent.systemPrompt,
        maxTokens: 300
      });

      // Update conversation history
      this.updateConversationHistory(userId, agentId, message, response.text);

      return {
        text: response.text,
        agent: agent.name,
        agentRole: agent.role,
        confidence: this.calculateConfidence(message, agentId),
        suggestions: this.generateSuggestions(message, context, agentId)
      };

    } catch (error) {
      console.error('LLM Agent processing error:', error);
      return {
        text: "I'm having trouble processing your request right now. Please try again in a moment.",
        agent: 'Error Handler',
        error: true
      };
    }
  }

  selectAgent(message, context) {
    const messageLower = message.toLowerCase();
    
    // Task-related keywords
    if (messageLower.includes('task') || messageLower.includes('todo') || 
        messageLower.includes('assign') || messageLower.includes('deadline') ||
        context.type === 'task') {
      return 'taskAgent';
    }

    // Expense-related keywords
    if (messageLower.includes('expense') || messageLower.includes('money') || 
        messageLower.includes('budget') || messageLower.includes('cost') ||
        context.type === 'expense') {
      return 'expenseAgent';
    }

    // Household-related keywords
    if (messageLower.includes('clean') || messageLower.includes('chore') || 
        messageLower.includes('household') || messageLower.includes('home') ||
        context.type === 'household') {
      return 'householdAgent';
    }

    // Default to general agent
    return 'generalAgent';
  }

  buildPrompt(message, context, agent, history) {
    let prompt = agent.systemPrompt + '\n\n';

    // Add context if available
    if (context.userInfo) {
      prompt += `User info: ${JSON.stringify(context.userInfo)}\n`;
    }

    if (context.groupInfo) {
      prompt += `Group context: ${JSON.stringify(context.groupInfo)}\n`;
    }

    // Add recent conversation history
    if (history.length > 0) {
      prompt += '\nRecent conversation:\n';
      history.slice(-3).forEach(entry => {
        prompt += `User: ${entry.message}\nAssistant: ${entry.response}\n`;
      });
    }

    prompt += `\nCurrent message: ${message}\n\nResponse:`;
    return prompt;
  }

  getConversationHistory(userId, agentId) {
    const key = `${userId}_${agentId}`;
    return this.conversationHistory.get(key) || [];
  }

  updateConversationHistory(userId, agentId, message, response) {
    const key = `${userId}_${agentId}`;
    const history = this.getConversationHistory(userId, agentId);
    
    history.push({
      message,
      response,
      timestamp: new Date().toISOString()
    });

    // Keep only last 10 exchanges
    if (history.length > 10) {
      history.splice(0, history.length - 10);
    }

    this.conversationHistory.set(key, history);
  }

  calculateConfidence(message, agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) return 0.5;

    const messageLower = message.toLowerCase();
    let confidence = 0.7; // Base confidence

    // Increase confidence if message matches agent specialties
    agent.specialties.forEach(specialty => {
      const keywords = this.getKeywordsForSpecialty(specialty);
      keywords.forEach(keyword => {
        if (messageLower.includes(keyword)) {
          confidence += 0.1;
        }
      });
    });

    return Math.min(confidence, 1.0);
  }

  getKeywordsForSpecialty(specialty) {
    const keywords = {
      'task_creation': ['create', 'add', 'new task', 'make'],
      'priority_setting': ['priority', 'urgent', 'important', 'asap'],
      'deadline_management': ['deadline', 'due', 'by when', 'schedule'],
      'task_breakdown': ['break down', 'steps', 'subtask', 'divide'],
      'expense_categorization': ['category', 'type', 'classify', 'group'],
      'budget_analysis': ['budget', 'spending', 'analysis', 'report'],
      'spending_insights': ['insight', 'pattern', 'trend', 'summary'],
      'cost_optimization': ['save', 'reduce', 'optimize', 'cheaper'],
      'chore_scheduling': ['schedule', 'routine', 'when', 'frequency'],
      'maintenance_reminders': ['maintain', 'check', 'service', 'repair'],
      'organization_tips': ['organize', 'tidy', 'arrange', 'system'],
      'household_advice': ['how to', 'advice', 'help', 'suggest']
    };

    return keywords[specialty] || [];
  }

  generateSuggestions(message, context, agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) return [];

    const suggestions = [];

    switch (agent.role) {
      case 'task_management':
        suggestions.push('Set a deadline for this task');
        suggestions.push('Break this down into smaller steps');
        suggestions.push('Assign this to a team member');
        break;

      case 'expense_management':
        suggestions.push('Categorize this expense');
        suggestions.push('Add receipt or photo');
        suggestions.push('Split with group members');
        break;

      case 'household_management':
        suggestions.push('Create a recurring reminder');
        suggestions.push('Add to household schedule');
        suggestions.push('Set up maintenance alerts');
        break;

      default:
        suggestions.push('Would you like me to help with anything else?');
        suggestions.push('Set a reminder for this');
        break;
    }

    return suggestions.slice(0, 3);
  }

  async getAgentStatus(agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) return null;

    return {
      name: agent.name,
      role: agent.role,
      specialties: agent.specialties,
      isActive: true,
      conversationCount: Array.from(this.conversationHistory.keys())
        .filter(key => key.endsWith(`_${agentId}`)).length
    };
  }

  async getAllAgentsStatus() {
    const status = {};
    for (const [agentId] of this.agents) {
      status[agentId] = await this.getAgentStatus(agentId);
    }
    return status;
  }
}

module.exports = LLMAgentService;
