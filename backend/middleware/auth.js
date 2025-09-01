const jwt = require('jsonwebtoken');
const User = require('../models/User');
const getJwtSecret = () => process.env.JWT_SECRET || 'temporary-dev-secret-please-add-real-secret';

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    console.log('🔐 Auth middleware - Headers:', req.headers.authorization ? 'Present' : 'Missing');

    if (!authHeader) {
      console.log('❌ No authorization header provided');
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    if (!authHeader.startsWith('Bearer ')) {
      console.log('❌ Invalid authorization header format');
      return res.status(401).json({ message: 'Access denied. Invalid token format.' });
    }

    const token = authHeader.split(' ')[1];
    console.log('🔍 Extracted token length:', token?.length || 0);

    if (!token || token === 'null' || token === 'undefined') {
      console.log('❌ No valid token found after Bearer');
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    // Debug: Check if token looks like a JWT
    if (token.split('.').length !== 3) {
      console.log('❌ Malformed JWT token detected. Parts:', token.split('.').length);
      return res.status(401).json({ message: 'Access denied. Invalid token format.' });
    }

    // Resolve JWT secret (fallback allowed in development)
    const secret = getJwtSecret();

    console.log('🔓 Verifying token with resolved JWT secret...');
    const decoded = jwt.verify(token, getJwtSecret());
    console.log('✅ Token verified successfully. User ID:', decoded.id);

    // Find user in database
    const user = await User.findById(decoded.id);
    if (!user) {
      console.log('❌ User not found in database for ID:', decoded.id);
      return res.status(401).json({ message: 'Access denied. User not found.' });
    }

    console.log('✅ Authenticated user:', user.id, user.email, 'ip:', req.ip, 'userAgent:', req.get('User-Agent'));
    req.user = user;
    next();
  } catch (error) {
    console.error('❌ Authentication error:', error.message);
    console.error('❌ Auth error stack:', error.stack);

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Access denied. Invalid token.' });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Access denied. Token expired.' });
    } else {
      return res.status(500).json({ message: 'Server error during authentication.' });
    }
  }
};

module.exports = authenticateToken;