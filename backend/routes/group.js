
const express = require('express');
const User = require('../models/User');
const protect = require('../middleware/auth');

const router = express.Router();

// @desc    Join a group
// @route   POST /api/group/join
router.post('/join', protect, async (req, res) => {
  try {
    const { groupCode } = req.body;
    const userId = req.user._id || req.user.id;

    if (!groupCode) {
      return res.status(400).json({
        success: false,
        error: 'Group code is required'
      });
    }

    // Update user's group code
    const updatedUser = await User.updateById(userId, { group_code: groupCode });

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Successfully joined group',
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        groupCode: updatedUser.group_code
      }
    });

  } catch (error) {
    console.error('❌ Join group error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to join group'
    });
  }
});

// @desc    Get all users in the same group
// @route   GET /api/group/users
router.get('/users', protect, async (req, res) => {
  try {
    const groupCode = req.user.group_code;

    if (!groupCode) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    const users = await User.find({ group_code: groupCode });

    // Remove sensitive information
    const sanitizedUsers = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      groupCode: user.group_code,
      createdAt: user.created_at
    }));

    res.json({
      success: true,
      users: sanitizedUsers
    });

  } catch (error) {
    console.error('❌ Get group users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get group members'
    });
  }
});

// @desc    Get group information
// @route   GET /api/group/info
router.get('/info', protect, async (req, res) => {
  try {
    const groupCode = req.user.group_code;

    if (!groupCode) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    const users = await User.find({ group_code: groupCode });

    res.json({
      success: true,
      group: {
        code: groupCode,
        memberCount: users.length,
        members: users.map(user => ({
          id: user.id,
          name: user.name,
          email: user.email
        }))
      }
    });

  } catch (error) {
    console.error('❌ Get group info error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get group information'
    });
  }
});

module.exports = router;
