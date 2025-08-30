
const ChatServer = require('./src/server/ChatServer');
const ChatClient = require('./src/client/ChatClient');
const MessageProcessor = require('./src/services/MessageProcessor');
const EmojiHandler = require('./src/services/EmojiHandler');
const ModerationService = require('./src/services/ModerationService');
const TypingIndicator = require('./src/services/TypingIndicator');

module.exports = {
  // Server-side components
  ChatServer,
  MessageProcessor,
  ModerationService,
  
  // Client-side components
  ChatClient,
  EmojiHandler,
  TypingIndicator,
  
  // Factory functions
  createChatServer: (httpServer, options) => new ChatServer(httpServer, options),
  createChatClient: (serverUrl, options) => new ChatClient(serverUrl, options),
  
  // Utilities
  utils: {
    sanitizeMessage: require('./src/utils/sanitizer'),
    formatTimestamp: require('./src/utils/formatter'),
    generateChatId: require('./src/utils/idGenerator')
  },
  
  // Version info
  version: require('./package.json').version
};
