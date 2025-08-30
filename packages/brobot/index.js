
const BroBotCore = require('./src/core/BroBotCore');
const TaskIntelligence = require('./src/services/TaskIntelligence');
const ExpenseIntelligence = require('./src/services/ExpenseIntelligence');
const ConversationEngine = require('./src/services/ConversationEngine');
const PredictiveAnalytics = require('./src/services/PredictiveAnalytics');
const EmotionalIntelligence = require('./src/services/EmotionalIntelligence');

module.exports = {
  BroBotCore,
  TaskIntelligence,
  ExpenseIntelligence,
  ConversationEngine,
  PredictiveAnalytics,
  EmotionalIntelligence,
  
  // Factory function for easy initialization
  createBroBot: (config) => new BroBotCore(config),
  
  // Version info
  version: require('./package.json').version
};
