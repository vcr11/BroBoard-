const express = require('express');
const router = express.Router();
const Availability = require('../models/Availability');
const protect = require('../middleware/auth');
const { executeQuery } = require('../utils/dbWrapper'); // Use the correct dbWrapper file
const authenticateToken = require('../middleware/auth'); // Assuming this is the correct middleware

// @desc    Get user availability
// @route   GET /api/availability
router.get('/', protect, async (req, res) => {
  try {
    console.log('🔍 Getting availability for user:', req.user?.id || req.user?._id);
    const userId = req.user._id || req.user.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
    }

    const availabilityRecords = await Availability.findByUserId(userId);

    // Get the latest availability record
    const latestAvailability = availabilityRecords && availabilityRecords.length > 0
      ? availabilityRecords[0]
      : null;

    let availabilityData = null;
    if (latestAvailability) {
      if (latestAvailability.availability_data) {
        availabilityData = typeof latestAvailability.availability_data === 'string'
          ? JSON.parse(latestAvailability.availability_data)
          : latestAvailability.availability_data;
      }
    }

    res.json({
      success: true,
      availability: availabilityData
    });
  } catch (error) {
    console.error('❌ Get availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve availability'
    });
  }
});

// @desc    Update user availability
// @route   POST /api/availability
// Submit availability
router.post('/', authenticateToken, async (req, res) => {
  try {
    console.log('Submitting availability:', req.body);
    const { availability } = req.body;
    const userId = req.user.id;

    if (!availability) {
      return res.status(400).json({ error: 'Availability data is required' });
    }

    // Get current week key
    const weekKey = getCurrentWeekKey();

    // Get user's group code
    const userResult = await pool.query('SELECT group_code FROM users WHERE id = $1', [userId]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const groupCode = userResult.rows[0].group_code;

    if (!groupCode) {
      return res.status(400).json({ error: 'User must be part of a group' });
    }

    // Check if availability already exists for this user and week
    const existingAvailability = await Availability.findByUserAndWeek(userId, weekKey);

    let result;
    if (existingAvailability) {
      // Update existing availability
      const updateQuery = `
        UPDATE availability 
        SET availability = $1, updated_at = NOW()
        WHERE user_id = $2 AND week_key = $3
        RETURNING *
      `;

      const updateResult = await pool.query(updateQuery, [JSON.stringify(availability), userId, weekKey]);
      result = updateResult.rows[0];
      console.log('Availability updated successfully');
    } else {
      // Create new availability record
      const createResult = await Availability.create({
        userId,
        weekKey,
        availability,
        groupCode
      });
      result = createResult;
      console.log('Creating new availability record');
    }

    if (result && result.availability && typeof result.availability === 'string') {
      result.availability = JSON.parse(result.availability);
    }

    res.json({ 
      success: true, 
      message: existingAvailability ? 'Availability updated successfully' : 'Availability created successfully',
      availability: result
    });
  } catch (error) {
    console.error('Error submitting availability:', error);
    res.status(500).json({ error: 'Failed to submit availability', details: error.message });
  }
});

module.exports = router;