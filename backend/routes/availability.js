
const express = require('express');
const Availability = require('../models/Availability');
const User = require('../models/User');
const protect = require('../middleware/auth');
const getCurrentWeek = require('../utils/weekKey');

const router = express.Router();

// @desc    Submit availability
// @route   POST /api/availability
router.post('/', protect, async (req, res) => {
  try {
    const { availability } = req.body;
    const userId = req.user._id || req.user.id;
    const weekKey = getCurrentWeek();

    if (!availability || typeof availability !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Valid availability data is required'
      });
    }

    // Check if availability already exists for this week
    const existingAvailability = await Availability.findByUserAndWeek(userId, weekKey);

    let result;
    if (existingAvailability) {
      // Update existing availability
      result = await Availability.updateByUserAndWeek(userId, weekKey, { availability });
    } else {
      // Create new availability
      result = await Availability.create({
        userId,
        weekKey,
        availability,
        groupCode: req.user.group_code
      });
    }

    res.json({
      success: true,
      message: 'Availability submitted successfully',
      availability: result
    });

  } catch (error) {
    console.error('❌ Submit availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit availability'
    });
  }
});

// @desc    Get current user's availability
// @route   GET /api/availability
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const weekKey = getCurrentWeek();

    const availability = await Availability.findByUserAndWeek(userId, weekKey);

    res.json({
      success: true,
      availability: availability ? availability.availability : null
    });

  } catch (error) {
    console.error('❌ Get availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get availability'
    });
  }
});

// @desc    Get all group members' availability
// @route   GET /api/availability/group
router.get('/group', protect, async (req, res) => {
  try {
    const groupCode = req.user.group_code;
    const weekKey = getCurrentWeek();

    const groupAvailability = await Availability.findByGroupAndWeek(groupCode, weekKey);

    res.json({
      success: true,
      availability: groupAvailability
    });

  } catch (error) {
    console.error('❌ Get group availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get group availability'
    });
  }
});

module.exports = router;
