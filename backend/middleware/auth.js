const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('No token provided');
    return res.status(401).json({ error: 'Access token required' });
  }

  const jwtSecret = process.env.JWT_SECRET || 'temporary-dev-secret-please-add-real-secret';

  jwt.verify(token, jwtSecret, (err, decoded) => {
    if (err) {
      console.error('JWT verification failed:', err.message);
      console.error('Token:', token.substring(0, 20) + '...');
      console.error('Secret used:', jwtSecret ? 'Present' : 'Missing');
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    console.log('Token verified successfully for user:', decoded.id);
    req.user = decoded;
    next();
  });
};

module.exports = authenticateToken;