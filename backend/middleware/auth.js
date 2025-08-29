
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    console.log('🔐 Auth middleware - Token present:', !!token);

    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({ error: 'Access token required' });
    }

    console.log('🔍 Verifying token with JWT_SECRET...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('✅ Token decoded successfully:', { userId: decoded.id });

    const user = await User.findById(decoded.id);
    console.log('👤 User lookup result:', user ? 'found' : 'not found');

    if (!user) {
      console.log('❌ User not found in database for ID:', decoded.id);
      return res.status(401).json({ error: 'Token invalid - user not found' });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      group_code: user.group_code,
      _id: user.id
    };

    console.log('✅ User authenticated successfully:', req.user.email);
    next();
  } catch (err) {
    console.error('❌ Auth middleware error:', err.message);
    if (err.name === 'JsonWebTokenError') {
      return res.status(403).json({ error: 'Invalid token format' });
    } else if (err.name === 'TokenExpiredError') {
      return res.status(403).json({ error: 'Token expired' });
    }
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

module.exports = authenticateToken;
