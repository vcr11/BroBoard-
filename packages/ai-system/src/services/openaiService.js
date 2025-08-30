
const OpenAI = require('openai');

class OpenAIService {
  constructor(config = {}) {
    this.apiKey = config.apiKey || process.env.OPENAI_API_KEY;
    this.model = config.model || 'gpt-4';
    
    if (!this.apiKey) {
      console.warn('⚠️ OpenAI API key not found. AI features will be limited.');
      this.client = null;
    } else {
      this.client = new OpenAI({
        apiKey: this.apiKey
      });
    }
  }

  async generateResponse(prompt, context = {}) {
    if (!this.client) {
      return {
        text: "I'm sorry, but AI features are currently unavailable. Please check the OpenAI API configuration.",
        error: true
      };
    }

    try {
      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: "system",
            content: "You are BroBot, a helpful AI assistant for household management and team collaboration. Be friendly, concise, and helpful."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: 500,
        temperature: 0.7
      });

      return {
        text: completion.choices[0].message.content,
        usage: completion.usage,
        model: completion.model
      };
    } catch (error) {
      console.error('OpenAI API Error:', error);
      return {
        text: "I'm experiencing some technical difficulties. Please try again in a moment.",
        error: true
      };
    }
  }

  async analyzeText(text, analysisType = 'sentiment') {
    if (!this.client) {
      return { error: 'OpenAI client not available' };
    }

    try {
      const prompt = this.getAnalysisPrompt(text, analysisType);
      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 200,
        temperature: 0.3
      });

      return JSON.parse(completion.choices[0].message.content);
    } catch (error) {
      console.error('Text analysis error:', error);
      return { error: error.message };
    }
  }

  getAnalysisPrompt(text, type) {
    const prompts = {
      sentiment: `Analyze the sentiment of this text and return a JSON object with "sentiment" (positive/negative/neutral), "confidence" (0-1), and "emotions" (array): "${text}"`,
      expense: `Analyze this expense description and return JSON with "category", "confidence", "tags": "${text}"`,
      task: `Analyze this task and return JSON with "priority" (low/medium/high), "estimatedTime", "category": "${text}"`
    };
    
    return prompts[type] || prompts.sentiment;
  }
}

module.exports = OpenAIService;
