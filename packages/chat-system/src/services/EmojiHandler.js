
class EmojiHandler {
  constructor(options = {}) {
    this.enableCustomEmojis = options.enableCustomEmojis !== false;
    this.maxCustomEmojis = options.maxCustomEmojis || 100;
    this.customEmojis = new Map();
    this.emojiStats = new Map();
    this.recentEmojis = new Map(); // userId -> recent emojis
  }

  initialize() {
    this.loadDefaultEmojis();
    console.log('😀 Emoji Handler initialized');
  }

  loadDefaultEmojis() {
    this.defaultEmojis = {
      'recent': ['👍', '❤️', '😂', '😮', '😢', '😡', '🎉', '🔥'],
      'people': [
        '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊',
        '😇', '🥰', '😍', '🤩', '😘', '😗', '☺️', '😚', '😙', '🥲', '😋', '😛',
        '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑',
        '😶', '😏', '😒', '🙄', '😬', '🤥', '😔', '😪', '🤤', '😴', '😷', '🤒'
      ],
      'nature': [
        '🌱', '🌿', '🍀', '🌳', '🌲', '🌴', '🌵', '🌷', '🌸', '🌹', '🌺', '🌻',
        '🌼', '🌽', '🥕', '🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈',
        '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒'
      ],
      'objects': [
        '⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏉', '🎱', '🏓', '🏸', '🥅', '🎯',
        '⛳', '🏑', '🏒', '🥍', '🏏', '🪃', '🥅', '⛸️', '🛼', '🛹', '🎿', '⛷️',
        '🏂', '🪂', '🏋️', '🤼', '🤸', '⛹️', '🤺', '🤾', '🏌️', '🏇', '🧘', '🏄'
      ],
      'symbols': [
        '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕',
        '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️',
        '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌'
      ]
    };
  }

  processEmojiReaction(userId, emoji, messageId) {
    try {
      // Validate emoji
      if (!this.isValidEmoji(emoji)) {
        return {
          success: false,
          error: 'Invalid emoji'
        };
      }

      // Update stats
      this.updateEmojiStats(emoji);
      this.updateRecentEmojis(userId, emoji);

      return {
        success: true,
        emoji,
        messageId,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  isValidEmoji(emoji) {
    // Check if it's a valid Unicode emoji or custom emoji
    const unicodeEmojiRegex = /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    
    return unicodeEmojiRegex.test(emoji) || 
           this.customEmojis.has(emoji) ||
           this.isDefaultEmoji(emoji);
  }

  isDefaultEmoji(emoji) {
    return Object.values(this.defaultEmojis).some(category => 
      Array.isArray(category) && category.includes(emoji)
    );
  }

  updateEmojiStats(emoji) {
    const current = this.emojiStats.get(emoji) || 0;
    this.emojiStats.set(emoji, current + 1);
  }

  updateRecentEmojis(userId, emoji) {
    if (!this.recentEmojis.has(userId)) {
      this.recentEmojis.set(userId, []);
    }

    const recent = this.recentEmojis.get(userId);
    
    // Remove if already exists
    const index = recent.indexOf(emoji);
    if (index > -1) {
      recent.splice(index, 1);
    }

    // Add to front
    recent.unshift(emoji);

    // Keep only last 8
    if (recent.length > 8) {
      recent.splice(8);
    }

    this.recentEmojis.set(userId, recent);
  }

  getRecentEmojis(userId) {
    return this.recentEmojis.get(userId) || this.defaultEmojis.recent;
  }

  getPopularEmojis(limit = 10) {
    return Array.from(this.emojiStats.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([emoji]) => emoji);
  }

  getEmojisByCategory(category = 'people') {
    return this.defaultEmojis[category] || [];
  }

  getAllCategories() {
    return Object.keys(this.defaultEmojis);
  }

  addCustomEmoji(name, imageUrl, userId) {
    if (!this.enableCustomEmojis) {
      return {
        success: false,
        error: 'Custom emojis are not enabled'
      };
    }

    if (this.customEmojis.size >= this.maxCustomEmojis) {
      return {
        success: false,
        error: 'Maximum custom emojis reached'
      };
    }

    if (this.customEmojis.has(name)) {
      return {
        success: false,
        error: 'Custom emoji name already exists'
      };
    }

    this.customEmojis.set(name, {
      name,
      imageUrl,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      usage: 0
    });

    return {
      success: true,
      name,
      imageUrl
    };
  }

  removeCustomEmoji(name, userId) {
    const emoji = this.customEmojis.get(name);
    
    if (!emoji) {
      return {
        success: false,
        error: 'Custom emoji not found'
      };
    }

    // Only creator can remove (or admin in the future)
    if (emoji.createdBy !== userId) {
      return {
        success: false,
        error: 'Not authorized to remove this emoji'
      };
    }

    this.customEmojis.delete(name);

    return {
      success: true,
      name
    };
  }

  getCustomEmojis() {
    return Array.from(this.customEmojis.values());
  }

  searchEmojis(query) {
    const results = [];
    const queryLower = query.toLowerCase();

    // Search default emojis by category
    for (const [category, emojis] of Object.entries(this.defaultEmojis)) {
      if (category.includes(queryLower)) {
        results.push(...emojis.slice(0, 5));
      }
    }

    // Search custom emojis by name
    for (const [name, emoji] of this.customEmojis) {
      if (name.toLowerCase().includes(queryLower)) {
        results.push(`:${name}:`);
      }
    }

    return results.slice(0, 20);
  }

  convertTextToEmojis(text) {
    const emojiMap = {
      ':)': '😊',
      ':-)': '😊',
      ':(': '😞',
      ':-(': '😞',
      ':D': '😃',
      ':-D': '😃',
      ';)': '😉',
      ';-)': '😉',
      ':P': '😛',
      ':-P': '😛',
      ':o': '😮',
      ':-o': '😮',
      '<3': '❤️',
      '</3': '💔',
      ':thumbsup:': '👍',
      ':thumbsdown:': '👎',
      ':heart:': '❤️',
      ':fire:': '🔥',
      ':party:': '🎉'
    };

    let convertedText = text;
    
    for (const [textEmoji, unicodeEmoji] of Object.entries(emojiMap)) {
      const regex = new RegExp(this.escapeRegex(textEmoji), 'g');
      convertedText = convertedText.replace(regex, unicodeEmoji);
    }

    return convertedText;
  }

  escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  getStats() {
    return {
      totalCustomEmojis: this.customEmojis.size,
      maxCustomEmojis: this.maxCustomEmojis,
      enableCustomEmojis: this.enableCustomEmojis,
      usersWithRecentEmojis: this.recentEmojis.size,
      totalEmojiUsage: Array.from(this.emojiStats.values()).reduce((a, b) => a + b, 0),
      categories: Object.keys(this.defaultEmojis),
      popularEmojis: this.getPopularEmojis(5)
    };
  }
}

module.exports = EmojiHandler;
