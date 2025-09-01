const crypto = require('crypto');

const idempotencyMiddleware = (req, res, next) => {
  const idempotencyKey = req.headers['idempotency-key'];
  
  if (idempotencyKey) {
    // Validate idempotency key format
    if (typeof idempotencyKey !== 'string' || idempotencyKey.length < 1 || idempotencyKey.length > 255) {
      return res.status(400).json({
        error: { 
          type: 'validation_error', 
          message: 'Invalid idempotency key format' 
        }
      });
    }
    
    req.idempotencyKey = idempotencyKey;
  }
  
  // Generate unique request ID for tracking
  req.requestId = crypto.randomUUID();
  
  next();
};

module.exports = idempotencyMiddleware;