const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const protect = require('../middleware/auth'); // Assuming this middleware verifies JWT and attaches user to req.user

const router = express.Router();

// Helper function to get user by ID (assuming it interacts with the User model)
// This function was used in the provided changes and is assumed to be available or defined elsewhere.
// For the purpose of this fix, we'll assume it looks like this:
async function getUser(userId) {
  try {
    const user = await User.findById(userId);
    if (user) {
      return {
        id: user.id || user._id,
        name: user.name,
        email: user.email,
        group_code: user.group_code // Assuming the model field is group_code
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    throw error; // Re-throw to be caught by the calling function
  }
}

// Helper function to authenticate token (similar to what protect middleware does)
// This is used in the modified '/me' endpoint.
async function authenticateToken(req, res) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.sendStatus(401); // if there isn't any token

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) {
      console.error('Token verification failed:', err);
      return res.status(403).json({ success: false, message: 'Invalid token' });
    }
    try {
      const user = await User.findById(decoded.id).select('-password'); // Fetch user and exclude password
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      // Attach user to request object for use in routes
      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        group_code: user.group_code
      };
      return req.user; // Return user for potential use by the caller
    } catch (error) {
      console.error('Error fetching user after token verification:', error);
      return res.status(500).json({ success: false, message: 'Server error' });
    }
  });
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
    const user = await User.create({ name, email, password, groupCode });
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
        groupCode: user.group_code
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
    const token = generateToken(user.id || user._id);

    console.log('✅ User logged in successfully:', email);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id || user._id,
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

// Get current user profile
router.get('/me', protect, async (req, res) => {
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
        groupCode: user.groupCode,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;


// @desc    Refresh JWT token
// @route   POST /api/auth/refresh
// Replacing the original refresh endpoint with the modified one.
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

module.exports = router;