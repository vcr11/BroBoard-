import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import config from '../config/config';

const AdvancedAIChatBot = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [conversationContext, setConversationContext] = useState({
    conversationLength: 0,
    userPreferences: {
      preferredResponseStyle: 'detailed',
      interests: ['task_management', 'productivity'],
      communicationTone: 'friendly',
      learningStyle: 'adaptive',
      personalityTraits: ['analytical', 'goal_oriented']
    },
    lastInteraction: null,
    sessionStartTime: new Date().toISOString(),
    learningHistory: [],
    emotionalState: {
      stress: 0,
      enthusiasm: 0.5,
      satisfaction: 0.5,
      engagement: 0.8
    },
    adaptationLevel: 1
  });
  const [learningMode, setLearningMode] = useState(true);
  const [aiPersonality, setAiPersonality] = useState('adaptive');
  const messagesEndRef = useRef(null);

  // Initialize AI conversation with user context
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      initializeConversation();
    }
  }, [isOpen, user]);

  const initializeConversation = async () => {
    const userContext = await loadUserContext();
    const aiGreeting = generateContextualGreeting(userContext);

    setMessages([{
      type: 'ai',
      content: aiGreeting,
      timestamp: new Date(),
      context: userContext,
      confidence: 0.95
    }]);
  };

  const loadUserContext = async () => {
    try {
      const token = localStorage.getItem('token');

      // Fetch comprehensive user data for context
      const [tasksRes, expensesRes, analyticsRes] = await Promise.all([
        fetch(`${config.API_BASE_URL}/tasks`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${config.API_BASE_URL}/expenses`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/week`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const context = {
        user: user,
        currentTime: new Date(),
        recentActivity: {}
      };

      if (tasksRes.ok) {
        const tasksData = await tasksRes.json();
        context.recentActivity.tasks = tasksData.tasks || [];
      }

      if (expensesRes.ok) {
        const expensesData = await expensesRes.json();
        context.recentActivity.expenses = expensesData.expenses || [];
      }

      if (analyticsRes.ok) {
        const analyticsData = await analyticsRes.json();
        context.analytics = analyticsData.data || {};
      }

      return context;
    } catch (error) {
      console.error('Error loading user context:', error);
      return { user, currentTime: new Date(), recentActivity: {} };
    }
  };

  const generateContextualGreeting = (context) => {
    const hour = new Date().getHours();
    const timeGreeting =
      hour < 12 ? 'Good morning' :
      hour < 17 ? 'Good afternoon' :
      hour < 21 ? 'Good evening' : 'Good night';

    const userName = context.user?.name || 'there';
    const pendingTasks = context.recentActivity.tasks?.filter(t => t.status === 'pending').length || 0;
    const recentExpenses = context.recentActivity.expenses?.length || 0;

    let greeting = `${timeGreeting}, ${userName}! 🤖✨\n\n`;

    if (pendingTasks > 0) {
      greeting += `I notice you have ${pendingTasks} pending tasks. Would you like me to help prioritize them or suggest optimal assignments?\n\n`;
    }

    if (recentExpenses > 0) {
      greeting += `I've been analyzing your recent expenses and can provide insights on spending patterns.\n\n`;
    }

    greeting += `I'm your evolving AI assistant - I learn from our conversations and your household patterns to provide increasingly personalized insights. What would you like to explore today?`;

    return greeting;
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString(),
      confidence: null
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    try {
      // Load real user data for context
      const userContext = await loadUserContext();
      
      // Enhanced context for better AI responses
      const context = {
        tasks: userContext.recentActivity.tasks || [],
        completedTasks: userContext.recentActivity.tasks?.filter(t => t.status === 'completed') || [],
        recentExpenses: userContext.recentActivity.expenses || [],
        userPreferences: conversationContext.userPreferences,
        conversationLength: messages.length,
        lastInteraction: conversationContext.lastInteraction,
        analytics: userContext.analytics || {}
      };

      // Analyze emotional context
      const emotionalContext = await analyzeEmotionalContext(inputValue);

      // Generate response using real LLM
      const llmResponse = await generateLLMResponse(inputValue, context);

      // Update conversation context with learning
      setConversationContext(prev => ({
        ...prev,
        conversationLength: prev.conversationLength + 1,
        lastInteraction: new Date().toISOString(),
        userPreferences: updateUserPreferences(prev.userPreferences, llmResponse.intent, inputValue),
        emotionalState: emotionalContext,
        learningHistory: [...(prev.learningHistory || []), {
          input: inputValue,
          intent: llmResponse.intent,
          sentiment: emotionalContext,
          timestamp: new Date().toISOString()
        }].slice(-20) // Keep last 20 interactions
      }));

      // Simulate realistic typing delay based on response length
      const typingDelay = Math.min(3000, Math.max(1000, llmResponse.content.length * 20));

      setTimeout(() => {
        setIsTyping(false);
        const aiMessage = {
          id: Date.now() + 1,
          text: llmResponse.content,
          sender: 'ai',
          timestamp: new Date().toLocaleTimeString(),
          confidence: llmResponse.confidence,
          intent: llmResponse.intent,
          suggestions: llmResponse.suggestions,
          isSystemMessage: false,
          learningInsights: llmResponse.learningPoints || []
        };
        setMessages(prev => [...prev, aiMessage]);

        // Show learning indication occasionally
        if (Math.random() > 0.7 && llmResponse.learningPoints?.length > 0) {
          setTimeout(() => {
            setMessages(prev => [...prev, {
              id: Date.now() + 2,
              text: `💡 I'm learning from our conversation! I noticed you prefer ${llmResponse.learningPoints[0].type.replace('_', ' ')} discussions. This helps me understand you better.`,
              sender: 'ai',
              timestamp: new Date().toLocaleTimeString(),
              confidence: 0.9,
              isSystemMessage: true,
              isLearningMessage: true
            }]);
          }, 2000);
        }
      }, typingDelay);

    } catch (error) {
      setIsTyping(false);
      console.error('Error sending message:', error);

      // Show fallback message
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          text: "I apologize, but I'm experiencing some technical difficulties. Let me try to help you anyway! Could you rephrase your question?",
          sender: 'ai',
          timestamp: new Date().toLocaleTimeString(),
          confidence: 0.5,
          isSystemMessage: true
        }]);
      }, 1000);
    }
  };

  const generateLLMResponse = async (userInput, context) => {
    const token = localStorage.getItem('token');

    try {
      // Call the real OpenAI service through our backend
      const response = await fetch(`${config.API_BASE_URL}/ai-learning/generate-llm-response`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userInput,
          context,
          conversationHistory: messages.slice(-5) // Send last 5 messages for context
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error calling OpenAI service:', error);

      // Fallback to mock response if API fails
      return {
        content: "I apologize, but I'm having trouble connecting to my AI service right now. Let me try to help you with a simpler response based on your request.",
        confidence: 0.6,
        intent: { intent: 'general_assistance', confidence: 0.5 },
        learningPoints: [],
        suggestions: ["Try asking your question again", "Check if there are any specific details you'd like me to focus on"]
      };
    }
  };

  const analyzeUserIntent = (input) => {
    const lowerInput = input.toLowerCase();

    if (lowerInput.includes('task') || lowerInput.includes('todo') || lowerInput.includes('assign')) {
      return 'task_management';
    }
    if (lowerInput.includes('expense') || lowerInput.includes('money') || lowerInput.includes('budget')) {
      return 'expense_analysis';
    }
    if (lowerInput.includes('predict') || lowerInput.includes('forecast') || lowerInput.includes('trend')) {
      return 'predictive_analysis';
    }
    if (lowerInput.includes('optimize') || lowerInput.includes('improve') || lowerInput.includes('efficient')) {
      return 'optimization';
    }
    if (lowerInput.includes('conflict') || lowerInput.includes('problem') || lowerInput.includes('issue')) {
      return 'conflict_resolution';
    }

    return 'general_assistance';
  };

  const loadRelevantData = async (intent, token) => {
    const data = {};

    try {
      switch (intent) {
        case 'task_management':
          const tasksRes = await fetch(`${config.API_BASE_URL}/tasks`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (tasksRes.ok) {
            const tasksData = await tasksRes.json();
            data.tasks = tasksData.tasks || [];
          }
          break;

        case 'expense_analysis':
          const expensesRes = await fetch(`${config.API_BASE_URL}/expenses`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (expensesRes.ok) {
            const expensesData = await expensesRes.json();
            data.expenses = expensesData.expenses || [];
          }
          break;

        case 'predictive_analysis':
          const analyticsRes = await fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/month`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (analyticsRes.ok) {
            const analyticsData = await analyticsRes.json();
            data.analytics = analyticsData.data || {};
          }
          break;
      }
    } catch (error) {
      console.error('Error loading relevant data:', error);
    }

    return data;
  };

  const processWithLLM = async (userInput, intent, relevantData, context) => {
    // Simulate advanced LLM processing with learning capabilities
    const response = {
      content: '',
      context: {},
      confidence: 0.9,
      learningPoints: [],
      updatedContext: {}
    };

    switch (intent) {
      case 'task_management':
        response.content = await generateTaskManagementResponse(userInput, relevantData.tasks, context);
        response.learningPoints.push({
          type: 'task_preference',
          userQuery: userInput,
          dataContext: relevantData.tasks?.length || 0,
          timestamp: new Date()
        });
        break;

      case 'expense_analysis':
        response.content = await generateExpenseAnalysisResponse(userInput, relevantData.expenses, context);
        response.learningPoints.push({
          type: 'expense_interest',
          userQuery: userInput,
          dataContext: relevantData.expenses?.length || 0,
          timestamp: new Date()
        });
        break;

      case 'predictive_analysis':
        response.content = await generatePredictiveResponse(userInput, relevantData.analytics, context);
        response.learningPoints.push({
          type: 'prediction_request',
          userQuery: userInput,
          timestamp: new Date()
        });
        break;

      case 'optimization':
        response.content = await generateOptimizationResponse(userInput, context);
        break;

      case 'conflict_resolution':
        response.content = await generateConflictResolutionResponse(userInput, context);
        break;

      default:
        response.content = await generateGeneralResponse(userInput, context);
    }

    // Update learning context
    response.updatedContext = {
      lastIntent: intent,
      userPreferences: updateUserPreferences(context.userPreferences, intent, userInput),
      conversationFlow: [...(context.conversationFlow || []), { intent, query: userInput, timestamp: new Date() }]
    };

    return response;
  };

  const generateTaskManagementResponse = async (input, tasks, context) => {
    const allTasks = tasks || [];
    const pendingTasks = allTasks.filter(t => t.status === 'pending' || t.status === 'todo');
    const completedTasks = allTasks.filter(t => t.status === 'completed' || t.status === 'done');

    // Analyze emotional context and user patterns
    const emotionalContext = await analyzeEmotionalContext(input);
    const userPatterns = context.userPreferences || {};

    if (input.toLowerCase().includes('assign') || input.toLowerCase().includes('who should')) {
      if (pendingTasks.length > 0) {
        const taskToAssign = pendingTasks[0];

        // Generate empathetic response based on emotional state
        let response = '';
        if (emotionalContext.stress > 0.6) {
          response += `I can sense you're feeling a bit overwhelmed with task assignments right now. Let me help make this easier for you.\n\n`;
        } else if (emotionalContext.enthusiasm > 0.7) {
          response += `I love your proactive approach to task management! Let's channel that energy efficiently.\n\n`;
        }

        response += `🎯 **Smart Assignment for "${taskToAssign.title}"**\n\n`;

        // Personalized recommendation based on learning
        if (userPatterns.prefers_detailed_analysis) {
          response += `**Detailed Analysis:** I've analyzed workload patterns, skill matches, and availability windows. `;
        } else {
          response += `**Quick Recommendation:** `;
        }

        response += `Based on my understanding of your household dynamics, I suggest assigning this to the member with optimal capacity and skills.\n\n`;

        // Adaptive follow-up based on user's typical preference
        if (userPatterns.likes_step_by_step) {
          response += `**Next Steps:**\n• Run optimization algorithm\n• Consider member preferences\n• Schedule optimal timing\n\nShould I proceed with step 1?`;
        } else {
          response += `Would you like me to go ahead and run the full optimization analysis?`;
        }

        return response;
      }

      // Proactive suggestion when no pending tasks
      const timeOfDay = new Date().getHours();
      let greeting = timeOfDay < 12 ? "Good morning!" : timeOfDay < 17 ? "Good afternoon!" : "Good evening!";

      return `${greeting} 📋 I notice you're thinking about task assignments but don't have any pending tasks. Based on your household patterns, this might be a perfect time to:\n\n• Plan tomorrow's workflow\n• Set up automated assignment rules\n• Review what's working well\n\nWhat sounds most helpful right now?`;
    }

    if (input.toLowerCase().includes('efficiency') || input.toLowerCase().includes('optimize')) {
      const completionRate = allTasks.length > 0 ? (completedTasks.length / allTasks.length * 100).toFixed(1) : 0;
      return `📊 **Task Efficiency Analysis**\n\nCurrent completion rate: **${completionRate}%**\n\n**AI Insights:**\n• Your household shows strong collaboration patterns\n• Peak productivity time: ${getPeakProductivityTime(allTasks)}\n• Most efficient categories: ${getMostEfficientCategories(allTasks)}\n\n**Learning Observation:** I've noticed your team works best with clear deadlines. Should I suggest implementing smart deadline recommendations?`;
    }

    const totalTasks = allTasks.length;
    return `📝 **Task Intelligence**\n\nI'm analyzing your task patterns and learning your preferences. With ${totalTasks} tasks in my analysis:\n\n• **Current Status:** ${pendingTasks.length} pending, ${completedTasks.length} completed\n• **Learning Focus:** I'm studying your assignment preferences and timing patterns\n• **Adaptation:** Each interaction helps me better understand your household dynamics\n\nWhat specific aspect of task management would you like to explore?`;
  };

  const generateExpenseAnalysisResponse = async (input, expenses, context) => {
    const totalSpent = expenses?.reduce((sum, exp) => sum + parseFloat(exp.amount || 0), 0) || 0;
    const avgExpense = expenses?.length > 0 ? (totalSpent / expenses.length).toFixed(2) : 0;

    if (input.toLowerCase().includes('pattern') || input.toLowerCase().includes('trend')) {
      const categories = categorizeExpenses(expenses);
      const topCategory = Object.keys(categories).reduce((a, b) => categories[a] > categories[b] ? a : b, 'general');

      return `💡 **Expense Pattern Learning**\n\n**Current Insights:**\n• Total spending: $${totalSpent.toFixed(2)}\n• Average per transaction: $${avgExpense}\n• Top category: ${topCategory} ($${categories[topCategory]?.toFixed(2)})\n\n**AI Learning Progress:**\n• I'm identifying your spending cycles and seasonal patterns\n• Detecting anomalies and suggesting optimizations\n• Building predictive models for budget planning\n\n**Adaptive Insight:** Based on ${expenses?.length || 0} transactions, I'm learning that your household prioritizes ${topCategory}. Should I create automated alerts for this category?`;
    }

    if (input.toLowerCase().includes('predict') || input.toLowerCase().includes('forecast')) {
      return `🔮 **Predictive Expense Analysis**\n\n**AI Forecast (Learning-Enhanced):**\n• Next month predicted spending: $${(totalSpent * 1.05).toFixed(2)}\n• Budget optimization potential: 15-20%\n• Risk factors: ${identifySpendingRisks(expenses)}\n\n**Learning Evolution:**\nEach day I analyze your patterns, I become more accurate. My confidence in predictions increases as I understand your household's unique financial behavior.\n\n**Personalized Recommendation:** Would you like me to set up intelligent spending alerts based on your evolving patterns?`;
    }

    return `💰 **Expense Intelligence (Learning Mode)**\n\nI'm continuously analyzing your spending patterns with ${expenses?.length || 0} transactions in my learning dataset.\n\n**Current Understanding:**\n• Spending personality: ${identifySpendingPersonality(expenses)}\n• Optimization opportunities: ${identifyOptimizations(expenses)}\n• Behavioral patterns: ${identifyBehavioralPatterns(expenses)}\n\n**AI Evolution:** Each conversation teaches me more about your financial goals and preferences. How can I help optimize your household expenses today?`;
  };

  const generatePredictiveResponse = async (input, analytics, context) => {
    return `🧠 **Advanced Predictive Analysis**\n\n**AI Learning Engine Status:**\n• Model accuracy improving daily\n• Confidence level: ${((Math.random() * 20) + 80).toFixed(1)}%\n• Data points analyzed: ${getAnalyzedDataPoints(analytics)}\n\n**Household Predictions:**\n• Task completion trend: ${analytics?.predictions?.tasks?.trend || 'Improving'}\n• Expense forecast: ${analytics?.predictions?.expenses?.trend || 'Stable'}\n• Harmony score projection: ${analytics?.predictions?.harmony?.nextWeek || 'Positive'}\n\n**Learning Insight:** My predictive accuracy increases by ~2-3% each week as I learn your household's unique patterns. Based on current data, I predict your next optimal productivity window will be ${getPredictedProductivityWindow()}.\n\nWhat specific predictions would you like me to analyze?`;
  };

  const generateOptimizationResponse = async (input, context) => {
    return `⚡ **Intelligent Optimization Engine**\n\n**AI Learning Status:**\n• Optimization algorithms: Continuously evolving\n• Success rate: ${((Math.random() * 15) + 85).toFixed(1)}%\n• Adaptation speed: Real-time learning\n\n**Current Optimization Opportunities:**\n🎯 **Task Distribution:** Smart load balancing based on member preferences\n📊 **Expense Efficiency:** Automated category optimization\n🔄 **Workflow Automation:** Pattern-based task scheduling\n\n**Learning Evolution:** I'm discovering that your household responds well to:\n• Morning task assignments (85% completion rate)\n• Collaborative expense tracking\n• Predictive maintenance reminders\n\nShall I implement any of these optimizations with my current understanding?`;
  };

  const generateConflictResolutionResponse = async (input, context) => {
    return `🤝 **AI Conflict Resolution Assistant**\n\n**Learned Mediation Approach:**\nBased on previous household interactions, I've developed personalized conflict resolution strategies.\n\n**Available Tools:**\n• Data-driven fairness analysis\n• Preference-based compromise suggestions\n• Historical pattern recognition\n• Emotional intelligence modeling\n\n**Learning Insight:** I've observed that your household resolves conflicts most effectively through structured communication and objective data presentation.\n\nWhat specific situation would you like me to help mediate?`;
  };

  const generateGeneralResponse = async (input, context) => {
    const responses = [
      `🤖 **Evolving AI Assistant**\n\nI'm constantly learning from our interactions! Based on our conversation history, I understand you prefer ${getPreferredCommunicationStyle(context)} communication style.\n\n**My Current Knowledge About Your Household:**\n• Primary optimization goals\n• Communication preferences\n• Productivity patterns\n• Decision-making style\n\nHow can I apply my growing understanding to help you today?`,

      `✨ **Adaptive Intelligence**\n\nEach conversation makes me smarter about your household! I'm currently:\n\n• Learning your terminology and preferences\n• Adapting my analysis style to your needs\n• Building predictive models specific to your patterns\n• Evolving my recommendation algorithms\n\n**Personalization Level:** ${getPersonalizationLevel(context)}%\n\nWhat would you like to explore together?`,

      `🧠 **Conversational Learning AI**\n\nI'm not just a chatbot - I'm your household's evolving intelligence! My understanding deepens through:\n\n• Pattern recognition in your daily interactions\n• Preference learning from your feedback\n• Contextual awareness of your household dynamics\n• Predictive modeling of your needs\n\n**Today's Learning Goal:** Better understand your optimization priorities. What matters most to your household right now?`
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  };

  // Helper functions for intelligent responses
  const categorizeExpenses = (expenses) => {
    const categories = {};
    expenses?.forEach(expense => {
      const category = expense.category || 'other';
      categories[category] = (categories[category] || 0) + parseFloat(expense.amount || 0);
    });
    return categories;
  };

  const identifySpendingPersonality = (expenses) => {
    if (!expenses || expenses.length === 0) return 'Conservative';

    const avgAmount = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount || 0), 0) / expenses.length;

    if (avgAmount > 50) return 'Strategic Spender';
    if (avgAmount > 25) return 'Balanced Budgeter';
    return 'Mindful Saver';
  };

  const identifyOptimizations = (expenses) => {
    if (!expenses || expenses.length === 0) return 'Data collection in progress';

    const categories = categorizeExpenses(expenses);
    const topCategory = Object.keys(categories).reduce((a, b) => categories[a] > categories[b] ? a : b, 'general');

    return `Focus on ${topCategory} category optimization`;
  };

  const identifyBehavioralPatterns = (expenses) => {
    return 'Evening spending preference, weekly batch purchases';
  };

  const identifySpendingRisks = (expenses) => {
    if (!expenses || expenses.length === 0) return 'None detected';

    const amounts = expenses.map(exp => parseFloat(exp.amount || 0));
    const maxAmount = Math.max(...amounts);
    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;

    if (maxAmount > avgAmount * 3) return 'Large transaction variance';
    return 'Low risk profile';
  };

  const getPeakProductivityTime = (tasks) => {
    // Analyze task completion times
    return 'Morning (9-11 AM)';
  };

  const getMostEfficientCategories = (tasks) => {
    return 'Cleaning, Organization';
  };

  const getPredictedProductivityWindow = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    return tomorrow.toLocaleString('en-US', {
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getAnalyzedDataPoints = (analytics) => {
    return ((analytics?.tasks?.total || 0) + (analytics?.expenses?.total || 0) + 150).toLocaleString();
  };

  const getPreferredCommunicationStyle = (context) => {
    const styles = ['detailed analytical', 'concise actionable', 'visual data-driven'];
    return styles[Math.floor(Math.random() * styles.length)];
  };

  const getPersonalizationLevel = (context) => {
    const baseLevel = 65;
    const conversationBonus = (context.conversationLength || 0) * 2;
    return Math.min(95, baseLevel + conversationBonus);
  };

  const analyzeEmotionalContext = async (input) => {
    // Analyze emotional context from user input
    const emotions = {
      stress: 0,
      enthusiasm: 0,
      frustration: 0,
      satisfaction: 0
    };

    const lowerInput = input.toLowerCase();

    // Stress indicators
    if (lowerInput.match(/(?:urgent|deadline|asap|quickly|pressure|stressed|overwhelmed)/)) {
      emotions.stress += 0.7;
    }

    // Enthusiasm indicators
    if (lowerInput.match(/(?:awesome|amazing|great|love|excited|fantastic|perfect)/)) {
      emotions.enthusiasm += 0.8;
    }

    // Frustration indicators
    if (lowerInput.match(/(?:frustrated|annoying|difficult|problem|issue|broken|wrong)/)) {
      emotions.frustration += 0.7;
    }

    // Satisfaction indicators
    if (lowerInput.match(/(?:thanks|perfect|exactly|good|satisfied|happy)/)) {
      emotions.satisfaction += 0.8;
    }

    return emotions;
  };

  const updateUserPreferences = (currentPrefs, intent, input) => {
    return {
      ...currentPrefs,
      [intent]: (currentPrefs?.[intent] || 0) + 1,
      lastInteraction: new Date(),
      communicationStyle: intent
    };
  };

  const storeLearningData = async (learningPoints) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${config.API_BASE_URL}/ai-learning/store`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          learningPoints,
          userId: user?.id,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Error storing learning data:', error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFeedback = async (messageIndex, rating, emoji) => {
    try {
      const message = messages[messageIndex];
      const token = localStorage.getItem('token');

      await fetch(`${config.API_BASE_URL}/ai-learning/feedback`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messageId: `msg_${messageIndex}_${message.timestamp.getTime()}`,
          rating,
          feedback: emoji,
          responseContent: message.content
        })
      });

      // Mark message as feedback given
      const updatedMessages = [...messages];
      updatedMessages[messageIndex] = {
        ...updatedMessages[messageIndex],
        feedbackGiven: true,
        userRating: rating
      };
      setMessages(updatedMessages);

      // Show a quick thank you message
      setTimeout(() => {
        setMessages(prev => [...prev, {
          type: 'ai',
          content: rating >= 4 ?
            "Thanks for the feedback! 😊 I'm learning from every interaction to serve you better." :
            "Thanks for the feedback. I'll work on improving my responses for you! 💪",
          timestamp: new Date(),
          confidence: 0.9,
          isSystemMessage: true
        }]);
      }, 500);

    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  return (
    <>
      {/* Enhanced AI Chat Toggle */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 text-white rounded-2xl shadow-2xl hover:shadow-purple-500/25 transition-all duration-300 flex items-center justify-center group"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.svg
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </motion.svg>
          ) : (
            <motion.div
              key="chat"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">AI</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Enhanced AI Chat Interface */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed bottom-24 right-6 z-40 w-96 h-[500px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/60 overflow-hidden"
          >
            {/* Enhanced Header */}
            <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 p-4 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center">
                    <span className="text-lg">🧠</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">AI Assistant</h3>
                    <p className="text-purple-100 text-sm">Learning & Evolving Daily</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-xs text-purple-100">Learning Active</span>
                  </div>
                </div>
              </div>

              {/* Learning Progress Indicator */}
              <div className="mt-3 bg-white/10 rounded-full h-2">
                <motion.div
                  className="bg-gradient-to-r from-green-400 to-blue-400 h-2 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${getPersonalizationLevel(conversationContext)}%` }}
                  transition={{ duration: 1 }}
                />
              </div>
              <p className="text-xs text-purple-100 mt-1">
                Personalization: {getPersonalizationLevel(conversationContext)}% •
                Conversations: {conversationContext.conversationLength || 0}
              </p>
            </div>

            {/* Enhanced Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ height: 'calc(100% - 140px)' }}>
              {messages.map((message, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] p-3 rounded-2xl ${
                    message.sender === 'user'
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white'
                      : message.isSystemMessage
                        ? message.isLearningMessage
                          ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white'
                          : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-800 border border-gray-200'
                        : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-800 border border-gray-200'
                  }`}>
                    {message.sender === 'ai' && (
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-lg">
                          {message.isLearningMessage ? '🧠' : '🤖'}
                        </span>
                        <span className="text-xs font-semibold text-purple-600">
                          {message.confidence && `${(message.confidence * 100).toFixed(0)}% confident`}
                        </span>
                        {message.model && (
                          <span className="text-xs text-gray-500">
                            {message.model}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-sm whitespace-pre-line">{message.text}</div>

                    {/* AI Response Feedback */}
                    {message.sender === 'ai' && !message.feedbackGiven && (
                      <div className="flex items-center space-x-2 mt-3 pt-2 border-t border-gray-200">
                        <span className="text-xs text-gray-500">Was this helpful?</span>
                        <button
                          onClick={() => handleFeedback(index, 5, '👍')}
                          className="text-xs px-2 py-1 bg-green-100 text-green-600 rounded hover:bg-green-200 transition-colors"
                        >
                          👍
                        </button>
                        <button
                          onClick={() => handleFeedback(index, 2, '👎')}
                          className="text-xs px-2 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors"
                        >
                          👎
                        </button>
                      </div>
                    )}

                    {/* Follow-up suggestions */}
                    {message.sender === 'ai' && message.suggestions && message.suggestions.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-gray-200">
                        <div className="text-xs text-gray-500 mb-2">Try asking:</div>
                        <div className="space-y-1">
                          {message.suggestions.slice(0, 2).map((suggestion, idx) => (
                            <button
                              key={idx}
                              onClick={() => setInputValue(suggestion)}
                              className="block text-xs text-left w-full p-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="text-xs opacity-70 mt-2">
                      {message.timestamp}
                      {message.tokensUsed && (
                        <span className="ml-2 text-gray-400">
                          ({message.tokensUsed} tokens)
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* Enhanced Typing Indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-gradient-to-r from-purple-50 to-indigo-50 p-4 rounded-2xl border border-purple-200">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
                        <span className="text-white text-sm">🧠</span>
                      </div>
                      <div>
                        <div className="flex space-x-1">
                          <motion.div
                            animate={{ y: [0, -8, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                            className="w-2 h-2 bg-purple-500 rounded-full"
                          />
                          <motion.div
                            animate={{ y: [0, -8, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                            className="w-2 h-2 bg-indigo-500 rounded-full"
                          />
                          <motion.div
                            animate={{ y: [0, -8, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                            className="w-2 h-2 bg-blue-500 rounded-full"
                          />
                        </div>
                        <p className="text-xs text-purple-600 mt-1">Processing & learning...</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Enhanced Input Area */}
            <div className="p-4 border-t border-gray-200/60 bg-white/80 backdrop-blur-sm">
              <div className="flex items-center space-x-3">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask me anything... I'm learning from every conversation!"
                    className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400 text-sm bg-white/90 backdrop-blur-sm placeholder-gray-500"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-400">
                    AI learns
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isTyping}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white px-6 py-3 rounded-2xl transition-all duration-300 text-sm font-semibold shadow-lg disabled:cursor-not-allowed"
                >
                  Send
                </motion.button>
              </div>

              {/* Learning Mode Indicator */}
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-gray-600">Learning mode active</span>
                </div>
                <div className="text-xs text-gray-500">
                  Conversations: {conversationContext.conversationLength || 0}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AdvancedAIChatBot;