const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  // Check for authorization header
  if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer')) {
    console.log('❌ No authorization header found for:', req.method, req.originalUrl);
    return res.status(401).json({
      success: false,
      message: 'Access denied. No authentication token provided.',
      code: 'NO_TOKEN'
    });
  }

  try {
    // Extract token from header
    token = req.headers.authorization.split(' ')[1];
    
    if (!token || token === 'undefined' || token === 'null') {
      console.log('❌ Invalid token format for:', req.method, req.originalUrl);
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid token format.',
        code: 'INVALID_TOKEN_FORMAT'
      });
    }

    console.log('🔐 Verifying token for request:', req.method, req.originalUrl);

    // Verify JWT secret exists
    if (!process.env.JWT_SECRET) {
      console.error('❌ JWT_SECRET not configured');
      return res.status(500).json({
        success: false,
        message: 'Server configuration error'
      });
    }

    // Verify and decode token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('✅ Token decoded successfully for user ID:', decoded.id);

    // Validate decoded token structure
    if (!decoded.id) {
      console.log('❌ Token missing user ID');
      return res.status(401).json({
        success: false,
        message: 'Invalid token structure',
        code: 'INVALID_TOKEN_STRUCTURE'
      });
    }

    // Get user from database
    const user = await User.findById(decoded.id);

    if (!user) {
      console.log('❌ User not found for ID:', decoded.id);
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists',
        code: 'USER_NOT_FOUND'
      });
    }

    // Attach user to request
    req.user = user;
    console.log('✅ User authenticated:', user.email, 'for', req.method, req.originalUrl);
    next();

  } catch (error) {
    console.error('❌ Token verification error:', error.message);
    
    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Authentication token has expired. Please log in again.',
        code: 'TOKEN_EXPIRED',
        expiredAt: error.expiredAt
      });
    } else if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token. Please log in again.',
        code: 'INVALID_TOKEN'
      });
    } else if (error.name === 'NotBeforeError') {
      return res.status(401).json({
        success: false,
        message: 'Authentication token not active yet.',
        code: 'TOKEN_NOT_ACTIVE'
      });
    }

    // Generic authentication error
    return res.status(401).json({
      success: false,
      message: 'Authentication failed. Please log in again.',
      code: 'AUTH_FAILED',
      error: error.message
    });
  }
};

module.exports = protect;