
/**
 * ID generation utilities for chat system
 */

/**
 * Generate a unique chat ID
 * @returns {string} - Unique chat ID
 */
function generateChatId() {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `chat_${timestamp}_${randomPart}`;
}

/**
 * Generate a unique message ID
 * @returns {string} - Unique message ID
 */
function generateMessageId() {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `msg_${timestamp}_${randomPart}`;
}

/**
 * Generate a unique user session ID
 * @returns {string} - Unique session ID
 */
function generateSessionId() {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `session_${timestamp}_${randomPart}`;
}

/**
 * Generate a unique channel ID
 * @returns {string} - Unique channel ID
 */
function generateChannelId() {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `channel_${timestamp}_${randomPart}`;
}

module.exports = generateChatId;
module.exports.generateChatId = generateChatId;
module.exports.generateMessageId = generateMessageId;
module.exports.generateSessionId = generateSessionId;
module.exports.generateChannelId = generateChannelId;
