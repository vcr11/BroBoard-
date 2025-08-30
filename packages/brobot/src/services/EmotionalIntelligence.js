
class EmotionalIntelligence {
  constructor(config = {}) {
    this.config = config;
    this.isHealthy = true;
    this.emotionalProfiles = new Map();
  }

  async initialize() {
    console.log('😊 Initializing Emotional Intelligence Service...');
    this.isHealthy = true;
    return { success: true };
  }

  async analyzeMessage(message, userId) {
    try {
      const sentiment = this.analyzeSentiment(message);
      const emotion = this.detectEmotion(message);
      const stress = this.detectStressLevel(message);
      
      const emotionalState = {
        sentiment, // positive, negative, neutral
        emotion, // happy, frustrated, excited, etc.
        stressLevel: stress, // low, medium, high
        confidence: 0.7,
        recommendations: this.generateEmotionalRecommendations(sentiment, emotion, stress)
      };

      // Update user's emotional profile
      this.updateEmotionalProfile(userId, emotionalState);
      
      return emotionalState;
    } catch (error) {
      console.error('Emotional analysis error:', error);
      return {
        sentiment: 'neutral',
        emotion: 'calm',
        stressLevel: 'low',
        confidence: 0.1,
        error: error.message
      };
    }
  }

  analyzeSentiment(message) {
    const lowerMessage = message.toLowerCase();
    
    // Positive indicators
    const positiveWords = ['great', 'awesome', 'good', 'excellent', 'happy', 'love', 'perfect', 'amazing', 'wonderful'];
    const positiveCount = positiveWords.filter(word => lowerMessage.includes(word)).length;
    
    // Negative indicators
    const negativeWords = ['bad', 'terrible', 'hate', 'awful', 'frustrated', 'angry', 'disappointed', 'worried', 'stressed'];
    const negativeCount = negativeWords.filter(word => lowerMessage.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  detectEmotion(message) {
    const lowerMessage = message.toLowerCase();
    
    // Emotion keywords mapping
    const emotionMap = {
      happy: ['happy', 'joy', 'excited', 'great', 'awesome', 'love'],
      frustrated: ['frustrated', 'annoyed', 'irritated', 'stuck', 'difficult'],
      worried: ['worried', 'concerned', 'anxious', 'nervous', 'stressed'],
      angry: ['angry', 'mad', 'furious', 'hate', 'terrible'],
      excited: ['excited', 'pumped', 'enthusiastic', 'eager', 'thrilled'],
      calm: ['calm', 'peaceful', 'relaxed', 'fine', 'okay']
    };
    
    let maxMatches = 0;
    let detectedEmotion = 'calm';
    
    Object.entries(emotionMap).forEach(([emotion, keywords]) => {
      const matches = keywords.filter(keyword => lowerMessage.includes(keyword)).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        detectedEmotion = emotion;
      }
    });
    
    return detectedEmotion;
  }

  detectStressLevel(message) {
    const lowerMessage = message.toLowerCase();
    
    const highStressWords = ['urgent', 'asap', 'immediately', 'crisis', 'emergency', 'overwhelmed', 'stressed'];
    const mediumStressWords = ['soon', 'worried', 'concerned', 'deadline', 'pressure'];
    
    const highStressCount = highStressWords.filter(word => lowerMessage.includes(word)).length;
    const mediumStressCount = mediumStressWords.filter(word => lowerMessage.includes(word)).length;
    
    if (highStressCount > 0) return 'high';
    if (mediumStressCount > 0) return 'medium';
    return 'low';
  }

  generateEmotionalRecommendations(sentiment, emotion, stressLevel) {
    const recommendations = [];
    
    if (stressLevel === 'high') {
      recommendations.push({
        type: 'stress_management',
        message: 'I notice you might be feeling stressed. Consider taking a short break or breaking tasks into smaller steps.',
        priority: 'high'
      });
    }
    
    if (emotion === 'frustrated') {
      recommendations.push({
        type: 'support',
        message: 'It sounds like you\'re having some challenges. Would you like me to help prioritize your tasks or suggest some solutions?',
        priority: 'medium'
      });
    }
    
    if (sentiment === 'positive' && emotion === 'excited') {
      recommendations.push({
        type: 'motivation',
        message: 'I love your enthusiasm! This is a great time to tackle those important tasks on your list.',
        priority: 'low'
      });
    }
    
    return recommendations;
  }

  updateEmotionalProfile(userId, emotionalState) {
    const profile = this.emotionalProfiles.get(userId) || {
      userId,
      sentimentHistory: [],
      emotionHistory: [],
      stressHistory: [],
      lastUpdated: null
    };
    
    // Keep only last 10 entries for history
    profile.sentimentHistory.push({ value: emotionalState.sentiment, timestamp: new Date() });
    profile.emotionHistory.push({ value: emotionalState.emotion, timestamp: new Date() });
    profile.stressHistory.push({ value: emotionalState.stressLevel, timestamp: new Date() });
    
    if (profile.sentimentHistory.length > 10) profile.sentimentHistory.shift();
    if (profile.emotionHistory.length > 10) profile.emotionHistory.shift();
    if (profile.stressHistory.length > 10) profile.stressHistory.shift();
    
    profile.lastUpdated = new Date();
    
    this.emotionalProfiles.set(userId, profile);
  }

  getEmotionalProfile(userId) {
    return this.emotionalProfiles.get(userId) || null;
  }
}

module.exports = EmotionalIntelligence;
