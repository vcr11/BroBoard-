const express = require('express');
const router = express.Router();
const Availability = require('../models/Availability');
const protect = require('../middleware/auth');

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
router.post('/', protect, async (req, res) => {
  try {
    console.log('📝 Updating availability for user:', req.user?.id || req.user?._id);
    console.log('📋 Availability data:', req.body);

    const userId = req.user._id || req.user.id;
    const { availability } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
    }

    if (!availability) {
      return res.status(400).json({
        success: false,
        error: 'Availability data is required'
      });
    }

    const result = await Availability.createOrUpdate(userId, availability);

    console.log('✅ Availability updated successfully for user:', userId);

    res.json({
      success: true,
      message: 'Availability updated successfully',
      availability: typeof result.availability_data === 'string' 
        ? JSON.parse(result.availability_data)
        : result.availability_data
    });
  } catch (error) {
    console.error('❌ Update availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit availability'
    });
  }
});

module.exports = router;