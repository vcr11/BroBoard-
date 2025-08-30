const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const { AILearningService } = require('@broboard/ai-system');
const { OpenAIService } = require('@broboard/ai-system');

// Initialize AI Learning Service
const aiLearningService = new AILearningService();

// Store learning data from conversations
router.post('/store', protect, async (req, res) => {
  try {
    const { learningPoints, userId } = req.body;
    const user = req.user;
    const targetUserId = userId || user.id;

    const results = [];

    for (const learningPoint of learningPoints) {
      const result = await aiLearningService.storeLearningPoint(targetUserId, learningPoint);
      results.push(result);
    }

    res.json({
      success: true,
      data: {
        stored: results.length,
        personalizedLevel: results[0]?.personalizedLevel || 0,
        adaptations: results[0]?.adaptations || []
      }
    });

  } catch (error) {
    console.error('AI learning storage error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to store AI learning data'
    });
  }
});

// Generate real LLM response using OpenAI
router.post('/generate-llm-response', protect, async (req, res) => {
  try {
    console.log('Received LLM request from user:', req.user.id);
    const { userInput, context, conversationHistory } = req.body;
    const userId = req.user.id;

    if (!userInput) {
      return res.status(400).json({
        success: false,
        error: 'User input is required'
      });
    }

    console.log('User input:', userInput);
    console.log('Context provided:', Object.keys(context || {}));

    // Check if OpenAI API key is configured
    console.log('Checking OpenAI API key configuration...');
    if (!process.env.OPENAI_API_KEY) {
      console.error('❌ OpenAI API key not configured in environment');
      return res.status(500).json({
        success: false,
        error: 'OpenAI API key not configured. Please add OPENAI_API_KEY to your environment variables.'
      });
    }
    console.log('✅ OpenAI API key found in environment');

    // Load user learning data
    const learningData = await aiLearningService.getUserLearningData(userId);
    console.log('Learning data loaded:', Object.keys(learningData || {}));

    // Generate personalized response
    console.log('Calling OpenAI service...');
    const response = await OpenAIService.generatePersonalizedResponse(
      userId,
      userInput,
      {
        user: { name: req.user.name, id: userId },
        recentActivity: context,
        conversationHistory
      },
      learningData
    );

    console.log('OpenAI response generated successfully');

    // Store learning data
    if (response.learningPoints && response.learningPoints.length > 0) {
      for (const learningPoint of response.learningPoints) {
        await aiLearningService.storeLearningPoint(userId, learningPoint);
      }
    }

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('OpenAI response generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate AI response',
      details: error.message
    });
  }
});

// Generate personalized AI response (this might be the old mocked one, to be replaced by LLM)
router.post('/generate-response', protect, async (req, res) => {
  try {
    const { query, intent, context } = req.body;
    const user = req.user;

    const response = await aiLearningService.generatePersonalizedResponse(
      user.id,
      query,
      intent,
      context
    );

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('AI response generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate personalized response'
    });
  }
});

// Process user feedback for learning improvement
router.post('/feedback', protect, async (req, res) => {
  try {
    const { messageId, rating, feedback, responseContent } = req.body;
    const user = req.user;

    // Store feedback in learning service
    const result = await aiLearningService.processFeedback(user.id, messageId, {
      rating,
      comments: feedback,
      responseContent
    });

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('AI feedback processing error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process feedback'
    });
  }
});

// Get user's AI learning insights
router.get('/insights', protect, async (req, res) => {
  try {
    const user = req.user;
    const insights = await aiLearningService.exportLearningInsights(user.id);

    res.json({
      success: true,
      data: {
        personalizationLevel: aiLearningService.calculatePersonalizationLevel(insights.user || {}),
        totalInteractions: insights.user?.interactions || 0,
        learnedPreferences: insights.user?.preferences || {},
        adaptations: insights.adaptations || {},
        qualityScore: insights.quality?.averageRating || 0
      }
    });

  } catch (error) {
    console.error('AI insights export error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export AI insights'
    });
  }
});

// Admin: Global AI learning analytics
router.get('/global-analytics', protect, async (req, res) => {
  try {
    // Only allow for admin users (you could add admin check here)
    const globalInsights = await aiLearningService.exportLearningInsights();

    res.json({
      success: true,
      data: globalInsights
    });

  } catch (error) {
    console.error('Global AI analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export global analytics'
    });
  }
});

// Trigger daily AI evolution
router.post('/evolve', protect, async (req, res) => {
  try {
    await aiLearningService.evolveDaily();

    res.json({
      success: true,
      data: {
        evolved: true,
        timestamp: new Date().toISOString(),
        message: 'AI has evolved with today\'s learning data'
      }
    });

  } catch (error) {
    console.error('AI evolution error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to evolve AI'
    });
  }
});

module.exports = router;