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

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    req.user = user;
    console.log('✅ Token verified for user:', user.id, 'accessing:', req.method, req.path);
    next();
  } catch (err) {
    console.error('❌ JWT verification error:', err.message, 'for:', req.method, req.path);

    // Check if it's a token expiration
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }

    return res.status(403).json({ success: false, error: 'Invalid token', code: 'INVALID_TOKEN' });
  }
};

module.exports = authenticateToken;