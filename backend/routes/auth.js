const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const protect = require('../middleware/auth');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Helper function to get user by ID
async function getUser(userId) {
  try {
    const user = await User.findById(userId);
    if (user) {
      return {
        id: user.id || user._id,
        name: user.name,
        email: user.email,
        group_code: user.group_code
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    throw error;
  }
}

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register user
// @route   POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, groupCode } = req.body;
    console.log('📝 Registration attempt:', { name, email, groupCode });

    // Validation
    if (!name || !email || !password || !groupCode) {
      return res.status(400).json({
        success: false,
        error: 'All fields are required'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid email address'
      });
    }

    // Password validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists'
      });
    }

    // Create new user (password will be hashed inside User.create)
    const user = await User.create({ 
      name, 
      email, 
      password, 
      group_code: groupCode 
    });
    const token = generateToken(user.id || user._id);

    console.log('✅ User registered successfully:', user._id);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user.id || user._id,
        name: user.name,
        email: user.email,
        groupCode: user.group_code,
        group_code: user.group_code
      }
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed. Please try again.'
    });
  }
});

// @desc    Login user
// @route   POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('🔐 Login attempt:', { email });

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password - ensure both values are strings
    if (!user.password || typeof user.password !== 'string' || !password) {
      console.log('❌ Invalid password format for user:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const isValidPassword = await bcrypt.compare(password.toString(), user.password);
    console.log('🔍 Password check result:', isValidPassword);

    if (!isValidPassword) {
      console.log('❌ Invalid password for user:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate JWT token
    const jwtSecret = process.env.JWT_SECRET || 'temporary-dev-secret-please-add-real-secret';
    const token = jwt.sign({ id: user.id }, jwtSecret, { expiresIn: '30d' });

    console.log('✅ Login successful for user:', user.email);
    console.log('🔑 Token generated successfully');

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        groupCode: user.group_code
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed. Please try again.'
    });
  }
});

// Verify token endpoint
router.get('/verify', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        groupCode: user.groupCode
      }
    });
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @desc    Get current user profile (alias for /me)
// @route   GET /api/auth/profile
router.get('/profile', protect, async (req, res) => {
  try {
    console.log('👤 Getting profile for user:', req.user.id);
    
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      console.log('❌ User not found for ID:', userId);
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    console.log('✅ User found:', user.email, 'Group:', user.group_code);

    // Create clean user object
    const userData = {
      id: user.id,
      _id: user.id,
      name: user.name,
      email: user.email,
      groupCode: user.group_code,
      group_code: user.group_code,
      created_at: user.created_at,
      email_verified: user.email_verified
    };

    res.json({
      success: true,
      user: userData
    });
  } catch (error) {
    console.error('❌ Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Get current user profile
// @route   GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  try {
    console.log('👤 Getting profile for user:', req.user.id);
    
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      console.log('❌ User not found for ID:', userId);
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    console.log('✅ User found:', user.email, 'Group:', user.group_code);

    // Create clean user object
    const userData = {
      id: user.id,
      _id: user.id,
      name: user.name,
      email: user.email,
      groupCode: user.group_code,
      group_code: user.group_code,
      created_at: user.created_at,
      email_verified: user.email_verified
    };

    res.json({
      success: true,
      user: userData
    });
  } catch (error) {
    console.error('❌ Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Refresh JWT token
// @route   POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  try {
    console.log('🔄 Token refresh request for userId:', req.body.userId);
    const { userId } = req.body;

    if (!userId) {
      console.log('❌ No userId provided for refresh');
      return res.status(400).json({
        success: false,
        message: 'User ID required'
      });
    }

    const user = await getUser(userId);
    if (!user) {
      console.log('❌ User not found for refresh:', userId);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate new token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    console.log('✅ Token refreshed successfully for user:', user.email);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        groupCode: user.group_code
      }
    });
  } catch (error) {
    console.error('❌ Token refresh error:', error);
    res.status(500).json({
      success: false,
      message: 'Token refresh failed'
    });
  }
});

// @desc    Cleanup database (development only)
// @route   POST /api/auth/cleanup
router.post('/cleanup', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        message: 'Not allowed in production'
      });
    }

    // For PostgreSQL, we'll clean up duplicate users
    const query = `
      DELETE FROM users a USING users b 
      WHERE a.id < b.id AND a.email = b.email
    `;
    const result = await global.pool.query(query);

    res.json({
      success: true,
      message: `Database cleaned up successfully. Removed ${result.rowCount} duplicates.`
    });
  } catch (error) {
    console.error('❌ Cleanup error:', error);
    res.status(500).json({
      success: false,
      message: 'Database cleanup failed',
      error: error.message
    });
  }
});

// @desc    Delete specific user (development only)  
// @route   DELETE /api/auth/user/:email
router.delete('/user/:email', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        message: 'Not allowed in production'
      });
    }

    const { email } = req.params;

    const query = 'DELETE FROM users WHERE email = $1 RETURNING *';
    const result = await global.pool.query(query, [email]);

    if (result.rowCount > 0) {
      console.log('✅ Deleted user:', email);
      res.json({
        success: true,
        message: `User ${email} deleted successfully.`
      });
    } else {
      res.status(404).json({
        success: false,
        message: `User ${email} not found.`
      });
    }
  } catch (error) {
    console.error('❌ Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message
    });
  }
});

// @desc    Verify JWT token
// @route   GET /api/auth/verify
router.get('/verify', protect, async (req, res) => {
  try {
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        group_code: user.group_code
      }
    });
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({
      success: false,
      error: 'Token verification failed'
    });
  }
});

module.exports = router;