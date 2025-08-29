const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('No token provided');
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'temporary-dev-secret-please-add-real-secret');
    req.user = decoded;
    console.log('Token verified for user:', decoded.id);

    // Add _id field for compatibility with auth routes
    if (decoded && decoded.id) {
      decoded._id = decoded.id;
    }

    req.user = decoded;

    next();
  } catch (err) {
    console.error('Token verification failed:', err.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = authenticateToken;