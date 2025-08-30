
class EmotionalIntelligenceService {
  constructor() {
    this.emotionalPatterns = new Map();
    this.empathyResponses = new Map();
    this.sentimentHistory = new Map();
  }

  // Analyze emotional state from text
  analyzeEmotionalState(text, userId) {
    const emotions = this.detectEmotions(text);
    const sentiment = this.analyzeSentiment(text);
    
    const emotionalProfile = {
      emotions: emotions,
      sentiment: sentiment,
      stress_level: this.calculateStressLevel(text),
      satisfaction: this.calculateSatisfaction(text),
      enthusiasm: this.calculateEnthusiasm(text),
      timestamp: new Date().toISOString()
    };

    // Store emotional history
    const userHistory = this.sentimentHistory.get(userId) || [];
    userHistory.push(emotionalProfile);
    this.sentimentHistory.set(userId, userHistory.slice(-50)); // Keep last 50

    return emotionalProfile;
  }

  detectEmotions(text) {
    const emotions = {
      frustration: 0,
      excitement: 0,
      confusion: 0,
      satisfaction: 0,
      stress: 0,
      joy: 0
    };

    const lowerText = text.toLowerCase();

    // Frustration indicators
    if (lowerText.match(/(?:frustrated|annoying|difficult|problem|issue|broken)/)) {
      emotions.frustration += 0.7;
    }

    // Excitement indicators
    if (lowerText.match(/(?:awesome|amazing|great|love|excited|fantastic)/)) {
      emotions.excitement += 0.8;
    }

    // Confusion indicators
    if (lowerText.match(/(?:confused|don't understand|unclear|help|how)/)) {
      emotions.confusion += 0.6;
    }

    // Stress indicators
    if (lowerText.match(/(?:urgent|asap|quickly|deadline|pressure)/)) {
      emotions.stress += 0.7;
    }

    return emotions;
  }

  generateEmpathyResponse(emotionalState, context) {
    const responses = {
      frustrated: [
        "I understand this can be frustrating. Let me help you work through this step by step.",
        "I can sense your frustration, and that's completely valid. Let's tackle this together.",
        "I hear that this is challenging for you. I'm here to make it easier."
      ],
      excited: [
        "I love your enthusiasm! Let's channel that energy into something amazing.",
        "Your excitement is contagious! I'm excited to help you achieve this.",
        "That's wonderful energy! Let's build something great together."
      ],
      confused: [
        "No worries at all - let me break this down in a clearer way.",
        "I understand the confusion. Let me explain this differently.",
        "That's a great question, and confusion is totally normal here."
      ],
      stressed: [
        "I can see this is time-sensitive. Let me prioritize the most important parts first.",
        "Let's focus on quick wins that will relieve some of that pressure.",
        "I understand the urgency. Here's the fastest path to your goal."
      ]
    };

    const dominantEmotion = Object.keys(emotionalState.emotions)
      .reduce((a, b) => emotionalState.emotions[a] > emotionalState.emotions[b] ? a : b);

    if (emotionalState.emotions[dominantEmotion] > 0.5) {
      const responseOptions = responses[dominantEmotion] || responses.confused;
      return responseOptions[Math.floor(Math.random() * responseOptions.length)];
    }

    return null;
  }

  calculateStressLevel(text) {
    const stressWords = ['urgent', 'deadline', 'asap', 'quickly', 'pressure', 'stressed'];
    const matches = stressWords.filter(word => text.toLowerCase().includes(word));
    return Math.min(1, matches.length * 0.25);
  }

  calculateSatisfaction(text) {
    const positiveWords = ['great', 'awesome', 'perfect', 'exactly', 'love', 'thanks'];
    const negativeWords = ['bad', 'wrong', 'broken', 'hate', 'terrible'];
    
    const positive = positiveWords.filter(word => text.toLowerCase().includes(word)).length;
    const negative = negativeWords.filter(word => text.toLowerCase().includes(word)).length;
    
    return Math.max(0, Math.min(1, (positive - negative + 2) / 4));
  }

  calculateEnthusiasm(text) {
    const enthusiasmIndicators = ['!', '!!', 'amazing', 'awesome', 'fantastic', 'love'];
    let score = 0;
    
    enthusiasmIndicators.forEach(indicator => {
      const count = (text.match(new RegExp(indicator, 'gi')) || []).length;
      score += count * 0.2;
    });
    
    return Math.min(1, score);
  }
}

module.exports = new EmotionalIntelligenceService();
