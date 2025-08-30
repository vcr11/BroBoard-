import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import config from '../config/config';

// Note: In a real implementation, these would be imported properly
// For now, we'll use the API endpoints that connect to the packages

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
      id: Date.now(),
      text: aiGreeting,
      sender: 'ai',
      timestamp: new Date().toLocaleTimeString(),
      confidence: 0.95
    }]);
  };

  const loadUserContext = async () => {
    try {
      const token = localStorage.getItem('token');

      // Fetch comprehensive user data for context
      const [tasksRes, expensesRes] = await Promise.all([
        fetch(`${config.API_BASE_URL}/tasks`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${config.API_BASE_URL}/expenses`, {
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

    let greeting = `${timeGreeting}, ${userName}! 🤖✨\n\n`;

    if (pendingTasks > 0) {
      greeting += `I notice you have ${pendingTasks} pending tasks. Would you like me to help prioritize them or suggest optimal assignments?\n\n`;
    }

    greeting += `I'm your evolving AI assistant - I learn from our conversations and your household patterns to provide increasingly personalized insights. What would you like to explore today?`;

    return greeting;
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
        lastInteraction: conversationContext.lastInteraction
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

      // Show actual error message
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          text: `❌ Error: ${error.message}\n\nPlease ensure:\n• Your OpenAI API key is properly configured\n• You have a stable internet connection\n• The backend service is running\n\nTry asking your question again.`,
          sender: 'ai',
          timestamp: new Date().toLocaleTimeString(),
          confidence: 0.0,
          isSystemMessage: true
        }]);
      }, 1000);
    }
  };

  const generateLLMResponse = async (userInput, context) => {
    const token = localStorage.getItem('token');

    try {
      console.log('Calling OpenAI API with context:', context);
      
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

      console.log('OpenAI API response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('OpenAI API error:', errorText);
        throw new Error(`API Error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('OpenAI API response:', data);
      
      if (!data.success || !data.data) {
        throw new Error('Invalid API response format');
      }

      return data.data;
    } catch (error) {
      console.error('Error calling OpenAI service:', error);
      
      // Show error message to user instead of fallback
      throw new Error(`AI service unavailable: ${error.message}. Please check your OpenAI API key and try again.`);
    }
  };

  const generateFallbackResponse = (userInput, context) => {
    const lowerInput = userInput.toLowerCase();

    if (lowerInput.includes('task') || lowerInput.includes('todo')) {
      const pendingTasks = context.tasks?.filter(t => t.status === 'pending').length || 0;
      return `I can help you with task management! You currently have ${pendingTasks} pending tasks. I can assist with task assignment, prioritization, or creating new tasks. What would you like to do?`;
    }

    if (lowerInput.includes('expense') || lowerInput.includes('money') || lowerInput.includes('budget')) {
      const totalExpenses = context.recentExpenses?.length || 0;
      return `I can help analyze your expenses! You have ${totalExpenses} recent expense records. I can provide spending insights, categorization, or budget optimization suggestions. What would you like to explore?`;
    }

    if (lowerInput.includes('analytics') || lowerInput.includes('insight')) {
      return `I can provide AI-powered analytics for your household! I analyze patterns in tasks, expenses, and member behavior to provide actionable insights. Would you like me to generate a comprehensive analysis?`;
    }

    return `Hello! I'm your AI assistant, ready to help with household management. I can assist with:

🎯 Task management and assignment
💰 Expense analysis and budgeting  
📊 Analytics and insights
⚡ Workflow optimization

What would you like to explore today?`;
  };

  const getPersonalizationLevel = (context) => {
    const baseLevel = 65;
    const conversationBonus = (context.conversationLength || 0) * 2;
    return Math.min(95, baseLevel + conversationBonus);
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
          messageId: `msg_${messageIndex}_${message.timestamp}`,
          rating,
          feedback: emoji,
          responseContent: message.text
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
          id: Date.now(),
          text: rating >= 4 ?
            "Thanks for the feedback! 😊 I'm learning from every interaction to serve you better." :
            "Thanks for the feedback. I'll work on improving my responses for you! 💪",
          sender: 'ai',
          timestamp: new Date().toLocaleTimeString(),
          confidence: 0.9,
          isSystemMessage: true
        }]);
      }, 500);

    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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