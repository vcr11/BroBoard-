// backend/middleware/auth.js

import jwt from 'jsonwebtoken';
// Removed User model import as it's no longer used
import dotenv from 'dotenv';
import { userDB } from '../database.js'; // Assuming userDB is exported from database.js

dotenv.config();

const protect = async (req, res, next) => {
  let token = req.headers.authorization;

  if (token && token.startsWith('Bearer')) {
    try {
      token = token.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await userDB.findById(decoded.id);
      if (user) {
        // Remove password from user object for security
        const { password, ...userWithoutPassword } = user;
        req.user = userWithoutPassword;
      }

      if (!user) {
        return res.status(401).json({ error: 'Token is valid but user not found' });
      }

      next();
    } catch (err) {
      console.error('Token error:', err);
      return res.status(401).json({ error: 'Not authorized, token failed' });
    }
  } else {
    return res.status(401).json({ error: 'Not authorized, no token' });
  }
};

export default protect;