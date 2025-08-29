const express = require('express');
const router = express.Router();
const Availability = require('../models/Availability');
const protect = require('../middleware/auth');
const { executeQuery } = require('../utils/db'); // Assuming executeQuery is in a utils file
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
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { availability } = req.body;
    const userId = req.user.id; // Assuming req.user.id is available after authenticateToken

    if (!availability) {
      return res.status(400).json({
        success: false,
        error: 'Availability data is required'
      });
    }

    console.log('Creating new availability record...');

    // Delete existing availability for this user
    await executeQuery(
      'DELETE FROM availability WHERE user_id = $1',
      [userId]
    );

    // Insert new availability data
    const result = await executeQuery(
      'INSERT INTO availability (user_id, availability_data, group_code) VALUES ($1, $2, $3) RETURNING *',
      [userId, JSON.stringify(availability), req.user.group_code] // Assuming req.user.group_code is available
    );

    console.log('Availability created successfully');

    res.json({
      success: true,
      message: 'Availability updated successfully',
      availability: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating availability:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update availability'
    });
  }
});

module.exports = router;