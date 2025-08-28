const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];
      console.log('🔐 Verifying token for request:', req.method, req.originalUrl);

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('✅ Token decoded successfully for user ID:', decoded.id);

      // Get user from the token
      const user = await User.findById(decoded.id);

      if (!user) {
        console.log('❌ User not found for ID:', decoded.id);
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      req.user = user;
      console.log('✅ User authenticated:', user.email);
      next();
    } catch (error) {
      console.error('❌ Token verification error:', error.message);
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired'
        });
      } else if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Authentication failed'
      });
    }
  } else {
    console.log('❌ No authorization header found');
    return res.status(401).json({
      success: false,
      message: 'No token provided'
    });
  }
};

module.exports = protect;