
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const advancedSecurityMiddleware = {
  // API rate limiting
  apiLimiter: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP',
    standardHeaders: true,
    legacyHeaders: false
  }),

  // Sensitive operation rate limiting
  sensitiveOperationsLimiter: rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // limit each IP to 5 password reset attempts per hour
    skipSuccessfulRequests: true
  }),

  // Content Security Policy
  csp: helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "wss:", "https:"]
    }
  }),

  // Data encryption for sensitive fields
  encryptSensitiveData: (data) => {
    // Implement encryption for sensitive user data
    return data;
  }
};

module.exports = advancedSecurityMiddleware;
