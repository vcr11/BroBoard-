const jwt = require('jsonwebtoken');
const User = require('../models/User');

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

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('❌ No token provided for:', req.method, req.path);
    return res.status(401).json({ success: false, error: 'Access token is required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      console.error('❌ JWT verification error:', err.message, 'for:', req.method, req.path);
      return res.status(403).json({ success: false, error: 'Invalid or expired token' });
    }

    console.log('✅ Token verified for user:', user.id, 'accessing:', req.method, req.path);
    req.user = user;
    next();
  });
};

module.exports = authenticateToken;