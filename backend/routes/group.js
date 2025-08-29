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

// @desc    Get all users in the same group
// @route   GET /api/group/users
router.get('/users', protect, async (req, res) => {
  try {
    // Handle both possible field names for compatibility
    const groupCode = req.user.group_code || req.user.groupCode;

    console.log('🔍 User data in group route:', {
      userId: req.user.id,
      groupCode: groupCode,
      userObject: req.user
    });

    if (!groupCode) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    // Removed cache logic
    // const cacheKey = cacheService.keys.groupUsers(groupCode);
    // let sanitizedUsers = await cacheService.get(cacheKey);

    // if (!sanitizedUsers) {
    //   console.log('🔍 Cache miss for group users, fetching from database');
    const users = await User.find({ group_code: groupCode });

    // Remove sensitive information
    const sanitizedUsers = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      groupCode: user.group_code,
      createdAt: user.created_at
    }));

    // Cache for 10 minutes
    // await cacheService.set(cacheKey, sanitizedUsers, 600);
    // } else {
    //   console.log('✅ Cache hit for group users');
    // }

    res.json({
      success: true,
      users: sanitizedUsers
    });

  } catch (error) {
    console.error('❌ Error fetching group users:', error);
    console.error('Error details:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch group users',
      details: error.message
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