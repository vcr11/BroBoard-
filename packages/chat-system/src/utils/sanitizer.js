
/**
 * Message sanitization utilities
 */

const DOMPurify = require('isomorphic-dompurify');

/**
 * Sanitize message content to prevent XSS and other security issues
 * @param {string} message - Raw message content
 * @returns {string} - Sanitized message
 */
function sanitizeMessage(message) {
  if (!message || typeof message !== 'string') {
    return '';
  }

  // Remove HTML tags and scripts
  let sanitized = DOMPurify.sanitize(message, { 
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: []
  });

  // Remove excessive whitespace
  sanitized = sanitized.replace(/\s+/g, ' ').trim();

  // Limit message length
  if (sanitized.length > 1000) {
    sanitized = sanitized.substring(0, 1000) + '...';
  }

  return sanitized;
}

/**
 * Sanitize username
 * @param {string} username - Raw username
 * @returns {string} - Sanitized username
 */
function sanitizeUsername(username) {
  if (!username || typeof username !== 'string') {
    return 'Anonymous';
  }

  // Remove special characters, keep alphanumeric and basic punctuation
  let sanitized = username.replace(/[^\w\s\-_.]/g, '');
  
  // Limit length
  if (sanitized.length > 50) {
    sanitized = sanitized.substring(0, 50);
  }

  return sanitized.trim() || 'Anonymous';
}

module.exports = sanitizeMessage;
module.exports.sanitizeMessage = sanitizeMessage;
module.exports.sanitizeUsername = sanitizeUsername;
