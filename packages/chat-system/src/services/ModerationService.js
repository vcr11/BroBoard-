
class ModerationService {
  constructor(options = {}) {
    this.strictMode = options.strictMode || false;
    this.bannedWords = new Set(options.bannedWords || this.getDefaultBannedWords());
    this.moderationRules = options.rules || this.getDefaultRules();
    this.userWarnings = new Map();
    this.autoModeration = options.autoModeration !== false;
  }

  async moderateMessage(messageData) {
    try {
      const content = messageData.content || messageData.text || '';
      const userId = messageData.userId || messageData.senderId;
      
      const moderationResult = {
        approved: true,
        confidence: 1.0,
        flags: [],
        actions: [],
        reason: null
      };

      // Check for banned words
      const bannedWordCheck = this.checkBannedWords(content);
      if (bannedWordCheck.found) {
        moderationResult.approved = false;
        moderationResult.flags.push('banned_words');
        moderationResult.reason = 'Contains prohibited content';
        moderationResult.confidence = 0.9;
      }

      // Check for spam patterns
      const spamCheck = this.checkSpamPatterns(content);
      if (spamCheck.isSpam) {
        moderationResult.approved = false;
        moderationResult.flags.push('spam');
        moderationResult.reason = 'Appears to be spam';
        moderationResult.confidence = spamCheck.confidence;
      }

      // Check message length and frequency
      const rateCheck = await this.checkMessageRate(userId);
      if (rateCheck.exceeded) {
        moderationResult.approved = false;
        moderationResult.flags.push('rate_limit');
        moderationResult.reason = 'Sending messages too quickly';
        moderationResult.actions.push('temporary_mute');
      }

      // Check for excessive caps
      const capsCheck = this.checkExcessiveCaps(content);
      if (capsCheck.excessive) {
        if (this.strictMode) {
          moderationResult.approved = false;
          moderationResult.reason = 'Excessive use of capital letters';
        } else {
          moderationResult.flags.push('excessive_caps');
          moderationResult.actions.push('warning');
        }
      }

      // Apply user-specific moderation
      const userModeration = await this.checkUserStatus(userId);
      if (userModeration.restricted) {
        moderationResult.approved = false;
        moderationResult.reason = userModeration.reason;
        moderationResult.flags.push('user_restricted');
      }

      // Handle warnings and escalation
      if (!moderationResult.approved || moderationResult.flags.length > 0) {
        await this.handleModerationAction(userId, moderationResult);
      }

      return moderationResult;

    } catch (error) {
      console.error('Moderation error:', error);
      return {
        approved: true, // Fail open for safety
        confidence: 0.1,
        flags: ['moderation_error'],
        actions: [],
        reason: 'Moderation system error',
        error: error.message
      };
    }
  }

  checkBannedWords(content) {
    const words = content.toLowerCase().split(/\s+/);
    const foundWords = [];

    for (const word of words) {
      if (this.bannedWords.has(word)) {
        foundWords.push(word);
      }
    }

    // Check for word variations and leetspeak
    const variations = this.checkWordVariations(content.toLowerCase());
    foundWords.push(...variations);

    return {
      found: foundWords.length > 0,
      words: foundWords,
      severity: foundWords.length > 2 ? 'high' : foundWords.length > 0 ? 'medium' : 'low'
    };
  }

  checkWordVariations(content) {
    const foundVariations = [];
    
    // Simple leetspeak detection
    const leetspeakMap = {
      '4': 'a', '3': 'e', '1': 'i', '0': 'o', '5': 's', '7': 't'
    };
    
    let normalizedContent = content;
    for (const [leet, normal] of Object.entries(leetspeakMap)) {
      normalizedContent = normalizedContent.replace(new RegExp(leet, 'g'), normal);
    }

    // Check against banned words again
    const words = normalizedContent.split(/\s+/);
    for (const word of words) {
      if (this.bannedWords.has(word) && !content.split(/\s+/).includes(word)) {
        foundVariations.push(word);
      }
    }

    return foundVariations;
  }

  checkSpamPatterns(content) {
    const spamIndicators = [
      {
        pattern: /(.)\1{5,}/g, // Repeated characters
        weight: 0.3,
        name: 'repeated_chars'
      },
      {
        pattern: /[A-Z]{15,}/g, // Excessive caps
        weight: 0.4,
        name: 'excessive_caps'
      },
      {
        pattern: /(http|www)/gi, // Links (contextual)
        weight: 0.2,
        name: 'contains_links'
      },
      {
        pattern: /[^\w\s]{10,}/g, // Excessive special characters
        weight: 0.5,
        name: 'special_chars'
      }
    ];

    let spamScore = 0;
    const triggeredPatterns = [];

    for (const indicator of spamIndicators) {
      if (indicator.pattern.test(content)) {
        spamScore += indicator.weight;
        triggeredPatterns.push(indicator.name);
      }
    }

    return {
      isSpam: spamScore >= 0.6,
      confidence: Math.min(spamScore, 1.0),
      score: spamScore,
      patterns: triggeredPatterns
    };
  }

  async checkMessageRate(userId) {
    const now = Date.now();
    const timeWindow = 60000; // 1 minute
    const maxMessages = 10;

    if (!this.userMessages) {
      this.userMessages = new Map();
    }

    const userMessages = this.userMessages.get(userId) || [];
    
    // Remove old messages outside time window
    const recentMessages = userMessages.filter(timestamp => now - timestamp < timeWindow);
    
    // Update the user's message history
    recentMessages.push(now);
    this.userMessages.set(userId, recentMessages);

    return {
      exceeded: recentMessages.length > maxMessages,
      count: recentMessages.length,
      limit: maxMessages,
      windowMs: timeWindow
    };
  }

  checkExcessiveCaps(content) {
    const capsCount = (content.match(/[A-Z]/g) || []).length;
    const totalLetters = (content.match(/[A-Za-z]/g) || []).length;
    
    if (totalLetters === 0) return { excessive: false, ratio: 0 };
    
    const capsRatio = capsCount / totalLetters;
    
    return {
      excessive: capsRatio > 0.7 && totalLetters > 10,
      ratio: capsRatio,
      capsCount,
      totalLetters
    };
  }

  async checkUserStatus(userId) {
    // This would typically check against a database
    const userWarnings = this.userWarnings.get(userId) || 0;
    
    return {
      restricted: userWarnings >= 3,
      reason: userWarnings >= 3 ? 'Too many warnings' : null,
      warningCount: userWarnings,
      status: userWarnings >= 3 ? 'restricted' : 'active'
    };
  }

  async handleModerationAction(userId, moderationResult) {
    try {
      // Issue warning for minor infractions
      if (moderationResult.flags.includes('excessive_caps') || 
          moderationResult.flags.includes('spam')) {
        const warnings = this.userWarnings.get(userId) || 0;
        this.userWarnings.set(userId, warnings + 1);
        
        console.log(`⚠️ Warning issued to user ${userId}: ${moderationResult.reason}`);
      }

      // Log moderation action
      console.log(`🛡️ Moderation action for user ${userId}:`, {
        approved: moderationResult.approved,
        flags: moderationResult.flags,
        reason: moderationResult.reason
      });

      return {
        success: true,
        actionsPerformed: moderationResult.actions
      };

    } catch (error) {
      console.error('Moderation action error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  addBannedWord(word) {
    this.bannedWords.add(word.toLowerCase());
  }

  removeBannedWord(word) {
    this.bannedWords.delete(word.toLowerCase());
  }

  updateModerationRules(newRules) {
    this.moderationRules = { ...this.moderationRules, ...newRules };
  }

  getUserWarnings(userId) {
    return this.userWarnings.get(userId) || 0;
  }

  clearUserWarnings(userId) {
    this.userWarnings.delete(userId);
  }

  getDefaultBannedWords() {
    // Basic list - would typically be loaded from configuration
    return [
      'spam', 'scam', 'fake', 'bot'
    ];
  }

  getDefaultRules() {
    return {
      maxMessageLength: 2000,
      maxMessagesPerMinute: 10,
      allowLinks: true,
      allowMentions: true,
      maxConsecutiveCaps: 20,
      autoMuteThreshold: 3
    };
  }

  getStats() {
    return {
      strictMode: this.strictMode,
      bannedWordsCount: this.bannedWords.size,
      totalWarnings: Array.from(this.userWarnings.values()).reduce((a, b) => a + b, 0),
      usersWithWarnings: this.userWarnings.size,
      autoModeration: this.autoModeration
    };
  }
}

module.exports = ModerationService;
