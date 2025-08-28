
const express = require('express');
const Announcement = require('../models/Announcement');
const protect = require('../middleware/auth');

const router = express.Router();

// @desc    Create an announcement
// @route   POST /api/announcements
router.post('/', protect, async (req, res) => {
  try {
    const { title, content, priority, expiresAt } = req.body;
    const createdBy = req.user._id || req.user.id;

    const announcementData = {
      title,
      content,
      createdBy,
      groupCode: req.user.group_code,
      priority: priority || 'normal',
      expiresAt
    };

    const announcement = await Announcement.create(announcementData);

    res.status(201).json({
      success: true,
      message: 'Announcement created successfully',
      data: announcement
    });
  } catch (error) {
    console.error('❌ Create announcement error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create announcement'
    });
  }
});

// @desc    Get group announcements
// @route   GET /api/announcements
router.get('/', protect, async (req, res) => {
  try {
    const announcements = await Announcement.findByGroupCode(req.user.group_code);

    res.json({
      success: true,
      announcements
    });
  } catch (error) {
    console.error('❌ Get announcements error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve announcements'
    });
  }
});

// @desc    Delete an announcement
// @route   DELETE /api/announcements/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    await Announcement.deleteById(id);

    res.json({
      success: true,
      message: 'Announcement deleted successfully'
    });
  } catch (error) {
    console.error('❌ Delete announcement error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete announcement'
    });
  }
});

module.exports = router;
