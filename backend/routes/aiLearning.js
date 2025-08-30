const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const AILearningService = require('../services/aiLearningService');
const OpenAIService = require('../services/openAIService'); // Assuming OpenAIService is set up

// Store learning data from conversations
router.post('/store', protect, async (req, res) => {
  try {
    const { learningPoints, userId } = req.body;
    const user = req.user;
    const targetUserId = userId || user.id;

    const results = [];

    for (const learningPoint of learningPoints) {
      const result = await AILearningService.storeLearningPoint(targetUserId, learningPoint);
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
    const { userInput, context, conversationHistory } = req.body;
    const user = req.user;

    // Get user's learning data for personalization
    const learningData = await AILearningService.getUserLearningData(user.id);

    // Use the real OpenAI service
    const response = await OpenAIService.generatePersonalizedResponse(
      user.id,
      userInput,
      {
        user: { name: user.name, id: user.id },
        recentActivity: context,
        conversationHistory
      },
      learningData
    );

    // Store learning points from this interaction
    if (response.learningPoints && response.learningPoints.length > 0) {
      await AILearningService.storeLearningPoint(user.id, response.learningPoints[0]);
    }

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('LLM generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate AI response'
    });
  }
});

// Generate personalized AI response (this might be the old mocked one, to be replaced by LLM)
router.post('/generate-response', protect, async (req, res) => {
  try {
    const { query, intent, context } = req.body;
    const user = req.user;

    const response = await AILearningService.generatePersonalizedResponse(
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

// Generate real LLM response using OpenAI
router.post('/generate-llm-response', protect, async (req, res) => {
  try {
    const { userInput, context, conversationHistory } = req.body;
    const user = req.user;

    // Get user's learning data for personalization
    const learningData = await AILearningService.exportLearningInsights(user.id);
    const userLearning = learningData.user || {};

    // Generate response using OpenAI
    const response = await OpenAIService.generatePersonalizedResponse(
      user.id,
      userInput,
      {
        ...context,
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        },
        conversationHistory
      },
      userLearning
    );

    // Store learning points from this interaction
    if (response.learningPoints && response.learningPoints.length > 0) {
      for (const learningPoint of response.learningPoints) {
        await AILearningService.storeLearningPoint(user.id, learningPoint);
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
      error: 'Failed to generate AI response',
      details: error.message
    });
  }
});

// Process user feedback for learning improvement
router.post('/feedback', protect, async (req, res) => {
  try {
    const { messageId, rating, feedback, responseContent } = req.body;
    const user = req.user;

    // Store feedback in learning service
    const result = await AILearningService.processFeedback(user.id, messageId, {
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
    const insights = await AILearningService.exportLearningInsights(user.id);

    res.json({
      success: true,
      data: {
        personalizationLevel: AILearningService.calculatePersonalizationLevel(insights.user || {}),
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
    const globalInsights = await AILearningService.exportLearningInsights();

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
    await AILearningService.evolveDaily();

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