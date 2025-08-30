
class MessageProcessor {
  constructor(options = {}) {
    this.maxLength = options.maxLength || 2000;
    this.enableMarkdown = options.enableMarkdown !== false;
    this.enableMentions = options.enableMentions !== false;
    this.enableEmojis = options.enableEmojis !== false;
  }

  async processMessage(message, type = 'text') {
    try {
      let processedMessage = message;

      // Basic validation
      if (!processedMessage || typeof processedMessage !== 'string') {
        throw new Error('Invalid message format');
      }

      // Trim and limit length
      processedMessage = processedMessage.trim();
      if (processedMessage.length > this.maxLength) {
        processedMessage = processedMessage.substring(0, this.maxLength);
      }

      // Process based on type
      switch (type) {
        case 'text':
          processedMessage = await this.processTextMessage(processedMessage);
          break;
        case 'markdown':
          processedMessage = await this.processMarkdownMessage(processedMessage);
          break;
        case 'system':
          processedMessage = await this.processSystemMessage(processedMessage);
          break;
        default:
          processedMessage = await this.processTextMessage(processedMessage);
      }

      return {
        content: processedMessage,
        type: type,
        mentions: this.extractMentions(processedMessage),
        links: this.extractLinks(processedMessage),
        metadata: {
          processed: true,
          originalLength: message.length,
          processedLength: processedMessage.length
        }
      };

    } catch (error) {
      console.error('Message processing error:', error);
      return {
        content: message,
        type: 'text',
        mentions: [],
        links: [],
        metadata: { processed: false, error: error.message }
      };
    }
  }

  async processTextMessage(message) {
    let processed = message;

    // Sanitize HTML
    processed = this.sanitizeHtml(processed);

    // Process mentions if enabled
    if (this.enableMentions) {
      processed = this.processMentions(processed);
    }

    // Process basic formatting
    if (this.enableMarkdown) {
      processed = this.processBasicMarkdown(processed);
    }

    return processed;
  }

  async processMarkdownMessage(message) {
    let processed = message;

    // Sanitize potentially dangerous markdown
    processed = this.sanitizeMarkdown(processed);

    // Process mentions
    if (this.enableMentions) {
      processed = this.processMentions(processed);
    }

    return processed;
  }

  async processSystemMessage(message) {
    // System messages are processed minimally for security
    return this.sanitizeHtml(message);
  }

  sanitizeHtml(text) {
    return text
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  sanitizeMarkdown(text) {
    // Remove potentially dangerous markdown elements
    return text
      .replace(/!\[.*?\]\(.*?\)/g, '') // Remove images
      .replace(/<script.*?>.*?<\/script>/gi, '') // Remove scripts
      .replace(/<iframe.*?>.*?<\/iframe>/gi, '') // Remove iframes
      .replace(/javascript:/gi, ''); // Remove javascript: protocols
  }

  processMentions(text) {
    // Convert @username to clickable mentions
    return text.replace(/@(\w+)/g, '<span class="mention" data-user="$1">@$1</span>');
  }

  processBasicMarkdown(text) {
    return text
      // Bold
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Italic
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      // Code inline
      .replace(/`(.*?)`/g, '<code>$1</code>')
      // Code blocks
      .replace(/```(.*?)```/gs, '<pre><code>$1</code></pre>')
      // Links
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  extractMentions(text) {
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;

    while ((match = mentionRegex.exec(text)) !== null) {
      mentions.push({
        username: match[1],
        position: match.index,
        length: match[0].length
      });
    }

    return mentions;
  }

  extractLinks(text) {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const links = [];
    let match;

    while ((match = urlRegex.exec(text)) !== null) {
      links.push({
        url: match[1],
        position: match.index,
        length: match[0].length
      });
    }

    return links;
  }

  validateMessage(message, rules = {}) {
    const errors = [];

    // Length validation
    if (rules.minLength && message.length < rules.minLength) {
      errors.push(`Message too short (minimum ${rules.minLength} characters)`);
    }

    if (rules.maxLength && message.length > rules.maxLength) {
      errors.push(`Message too long (maximum ${rules.maxLength} characters)`);
    }

    // Content validation
    if (rules.noLinks && this.extractLinks(message).length > 0) {
      errors.push('Links are not allowed');
    }

    if (rules.noMentions && this.extractMentions(message).length > 0) {
      errors.push('Mentions are not allowed');
    }

    // Spam detection
    if (this.detectSpam(message)) {
      errors.push('Message appears to be spam');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  detectSpam(message) {
    // Simple spam detection
    const spamPatterns = [
      /(.)\1{10,}/, // Repeated characters
      /[A-Z]{20,}/, // Excessive caps
      /(buy|sell|click|visit|website|link).{0,20}(now|here|today)/i, // Spam keywords
    ];

    return spamPatterns.some(pattern => pattern.test(message));
  }

  getStats() {
    return {
      maxLength: this.maxLength,
      enableMarkdown: this.enableMarkdown,
      enableMentions: this.enableMentions,
      enableEmojis: this.enableEmojis
    };
  }
}

module.exports = MessageProcessor;
