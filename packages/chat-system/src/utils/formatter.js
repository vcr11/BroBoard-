
/**
 * Timestamp and message formatting utilities
 */

/**
 * Format timestamp for display
 * @param {Date|string|number} timestamp - Timestamp to format
 * @returns {string} - Formatted timestamp
 */
function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  
  if (isNaN(date.getTime())) {
    return 'Invalid Date';
  }

  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  // If less than 1 minute ago
  if (diffMins < 1) {
    return 'just now';
  }
  
  // If less than 1 hour ago
  if (diffMins < 60) {
    return `${diffMins}m ago`;
  }
  
  // If less than 24 hours ago
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  
  // If less than 7 days ago
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }
  
  // For older messages, show date
  return date.toLocaleDateString();
}

/**
 * Format message content for display
 * @param {string} content - Message content
 * @returns {string} - Formatted content
 */
function formatMessageContent(content) {
  if (!content || typeof content !== 'string') {
    return '';
  }

  // Convert URLs to clickable links (basic implementation)
  content = content.replace(
    /(https?:\/\/[^\s]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  // Convert line breaks to HTML
  content = content.replace(/\n/g, '<br>');

  return content;
}

module.exports = formatTimestamp;
module.exports.formatTimestamp = formatTimestamp;
module.exports.formatMessageContent = formatMessageContent;
