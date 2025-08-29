const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const User = require('../models/User');

// Enhanced rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  // Enhanced security logging
  const requestInfo = {
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString(),
    endpoint: req.path,
    method: req.method
  };

  if (!token) {
    console.log('No token provided', requestInfo);
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    // Get user from token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      console.log('User not found for ID:', decoded.id, requestInfo);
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

    console.log('🔍 Authenticated user:', req.user.id, req.user.email, requestInfo);
    next();
  } catch (err) {
    console.error('Token verification failed:', err.message, requestInfo);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = authenticateToken;