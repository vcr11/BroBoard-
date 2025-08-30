const express = require('express');
const User = require('../models/User');
const protect = require('../middleware/auth');
// Removed caching for minimal application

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

    // Invalidate group cache for both old and new groups
    // Removed cache invalidation as caching is removed
    // if (req.user.group_code && req.user.group_code !== groupCode) {
    //   await cacheService.invalidateGroupCache(req.user.group_code);
    // }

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

// @desc    Get all users in the current user's group
// @route   GET /api/group/users
router.get('/users', protect, async (req, res) => {
  try {
    console.log('📋 Fetching group users for user:', req.user.id);

    const userId = req.user.id || req.user._id;
    const currentUser = await User.findById(userId);

    if (!currentUser) {
      console.log('❌ User not found:', userId);
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    console.log('✅ Current user found:', currentUser.email, 'Group:', currentUser.group_code);

    if (!currentUser.group_code) {
      console.log('❌ User has no group code');
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    const groupUsers = await User.find({ group_code: currentUser.group_code });
    console.log('📋 Found', groupUsers.length, 'users in group:', currentUser.group_code);

    // Format user data for response with more details
    const usersData = groupUsers.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      groupCode: user.group_code,
      createdAt: user.created_at,
      isCurrentUser: user.id === currentUser.id
    }));

    res.json({
      success: true,
      users: usersData,
      group: {
        code: currentUser.group_code,
        memberCount: usersData.length
      }
    });
  } catch (error) {
    console.error('❌ Get group users error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Get group information
// @route   GET /api/group/info
router.get('/info', protect, async (req, res) => {
  try {
    // Handle both possible field names for compatibility
    const groupCode = req.user.group_code || req.user.groupCode;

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