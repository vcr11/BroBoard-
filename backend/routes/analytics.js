
const express = require('express');
const protect = require('../middleware/auth');
const { createBroBot } = require('@broboard/brobot');

const router = express.Router();

// Get fairness metrics for the group
router.get('/fairness', protect, async (req, res) => {
  try {
    const user = req.user;
    const broBot = createBroBot();
    const metrics = await broBot.calculateFairnessMetrics(user.group_code);
    
    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    console.error('Error fetching fairness metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate fairness metrics'
    });
  }
});

// Get mediation suggestions
router.post('/mediation', protect, async (req, res) => {
  try {
    const user = req.user;
    const { conflictType } = req.body;
    
    const broBot = createBroBot();
    const suggestions = await broBot.generateMediationSuggestions(
      user.group_code, 
      conflictType
    );
    
    res.json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    console.error('Error generating mediation suggestions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate mediation suggestions'
    });
  }
});

// Performance analytics endpoint
router.get('/performance/:timeRange', protect, async (req, res) => {
  try {
    const { timeRange } = req.params;
    const user = req.user;
    
    const broBot = createBroBot();
    const metrics = await broBot.calculateFairnessMetrics(user.group_code);
    
    res.json({
      success: true,
      data: {
        fairness: metrics,
        timeRange,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching performance analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance analytics'
    });
  }
});

module.exports = router;
