
<old_str>const OpenAIService = require('./src/services/openaiService');
const AILearningService = require('./src/services/aiLearningService');
const LLMAgentService = require('./src/services/llmAgentService');
const AIExpenseService = require('./src/services/aiExpenseService');
const NeuralNetworkService = require('./src/services/neuralNetworkService');

module.exports = {
  OpenAIService,
  AILearningService,
  LLMAgentService,
  AIExpenseService,
  NeuralNetworkService
};</old_str>
<new_str>const OpenAIService = require('./src/services/openaiService');
const AILearningService = require('./src/services/aiLearningService');
const LLMAgentService = require('./src/services/llmAgentService');
const AIExpenseService = require('./src/services/aiExpenseService');
const NeuralNetworkService = require('./src/services/neuralNetworkService');

module.exports = {
  OpenAIService,
  AILearningService,
  LLMAgentService,
  AIExpenseService,
  NeuralNetworkService,
  
  // Factory functions for easy initialization
  createOpenAIService: (config) => new OpenAIService(config),
  createAILearningService: (config) => new AILearningService(config),
  createLLMAgentService: (config) => new LLMAgentService(config),
  createAIExpenseService: (config) => new AIExpenseService(config),
  createNeuralNetworkService: (config) => new NeuralNetworkService(config),
  
  // Version info
  version: require('./package.json').version
};</new_str>
