const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const User = require('../models/User');

// Simple in-memory cache for user data (cleared on server restart)
const userCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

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

  // COMPREHENSIVE DEBUG LOGGING
  console.log('🔍 Backend Auth Debug:', {
    hasAuthHeader: !!authHeader,
    authHeaderPreview: authHeader ? `${authHeader.substring(0, 20)}...` : 'NO_AUTH_HEADER',
    hasToken: !!token,
    tokenPreview: token ? `${token.substring(0, 10)}...` : 'NO_TOKEN',
    fullToken: token, // Temporary for debugging
    allHeaders: Object.keys(req.headers).reduce((acc, key) => {
      if (key.toLowerCase().includes('auth') || key.toLowerCase().includes('token')) {
        acc[key] = req.headers[key];
      }
      return acc;
    }, {}),
    requestInfo,
    timestamp: new Date().toISOString()
  });

  if (!token) {
    console.log('❌ No token provided', requestInfo);
    return res.status(401).json({ error: 'Access token required' });
  }

  // Check for demo/test tokens immediately
  if (token === 'demo-token' || token === 'test-token' || token.startsWith('demo-') || token.startsWith('test-')) {
    console.error('🚨 DEMO/TEST TOKEN BLOCKED:', {
      token: token,
      tokenLength: token.length,
      requestInfo,
      allRequestHeaders: req.headers,
      timestamp: new Date().toISOString()
    });
    return res.status(403).json({ error: 'Invalid token - demo tokens not allowed' });
  }

  try {
    // Basic token format validation before JWT verification
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      console.log('Malformed JWT token detected - Parts:', tokenParts.length, 'Token preview:', token.substring(0, 20) + '...', requestInfo);
      return res.status(403).json({ error: 'Invalid token format' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check cache first
    const cacheKey = `user_${decoded.id}`;
    const cached = userCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      req.user = cached.user;
      console.log('✅ Found user in cache:', req.user.email);
      return next();
    }

    // Fetch user from database
    console.log('🔍 Looking for user with ID:', decoded.id);
    const user = await User.findById(decoded.id);

    if (!user) {
      userCache.delete(cacheKey); // Remove from cache if user is deleted
      console.log('User not found for ID:', decoded.id, requestInfo);
      return res.status(401).json({ error: 'Token invalid - user not found' });
    }

    // Cache the user data
    userCache.set(cacheKey, {
      user,
      timestamp: Date.now()
    });

    // Ensure user has the group_code property
    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      group_code: user.group_code,
      _id: user.id // For compatibility
    };

    console.log('✅ Found user:', req.user.email, 'Group:', req.user.group_code, requestInfo);
    next();
  } catch (err) {
    console.error('Token verification failed:', err.message, requestInfo);
    // If token verification fails, clear any potentially stale cache entry
    const userIdFromError = err.message.includes('jwt malformed') ? null : jwt.decode(token)?.id;
    if (userIdFromError) {
      userCache.delete(`user_${userIdFromError}`);
    }
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

module.exports = authenticateToken;