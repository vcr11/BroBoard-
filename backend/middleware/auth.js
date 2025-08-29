const jwt = require('jsonwebtoken');
const User = require('../models/User'); // Assuming User model is in '../models/User'

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('No token provided');
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    // Get user from token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      console.log('User not found for ID:', decoded.id);
      return res.status(401).json({ error: 'Token invalid - user not found' });
    }

    // Ensure user has the group_code property
    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      group_code: user.group_code,
      _id: user.id // For compatibility
    };

    console.log('🔍 Authenticated user:', req.user.id, req.user.email);
    next();
  } catch (err) {
    console.error('Token verification failed:', err.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = authenticateToken;