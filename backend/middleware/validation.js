const { body, param, query, validationResult } = require('express-validator');

// Validation middleware
const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map(validation => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  };
};

// Common validations
const validateAvailability = [
  body('slots').isArray().withMessage('Slots must be an array'),
  body('slots.*.dayOfWeek').isInt({ min: 0, max: 6 }).withMessage('Day of week must be 0-6'),
  body('slots.*.startTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid start time format'),
  body('slots.*.endTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid end time format'),
  body('slots.*.type').optional().isIn(['hard', 'prefer']).withMessage('Type must be hard or prefer')
];

const validateTemplate = [
  body('name').trim().isLength({ min: 1, max: 255 }).withMessage('Name is required and must be under 255 characters'),
  body('scope').isIn(['day', 'week', 'month']).withMessage('Scope must be day, week, or month'),
  body('rules').isArray().withMessage('Rules must be an array'),
  body('rules.*.taskName').trim().isLength({ min: 1, max: 255 }).withMessage('Task name is required'),
  body('rules.*.effortHours').isFloat({ min: 0.1, max: 24 }).withMessage('Effort hours must be between 0.1 and 24'),
  body('rules.*.priority').optional().isInt({ min: 0, max: 3 }).withMessage('Priority must be 0-3')
];

const validateAssignmentPreview = [
  body('templateId').isInt({ min: 1 }).withMessage('Valid template ID required'),
  body('periodStart').isISO8601().withMessage('Valid start date required'),
  body('periodEnd').isISO8601().withMessage('Valid end date required'),
  body('weights').optional().isObject().withMessage('Weights must be an object')
];

// Sanitization helpers
const sanitizeInput = (req, res, next) => {
  // Remove potential XSS
  const sanitize = (obj) => {
    for (let key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = obj[key].replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitize(obj[key]);
      }
    }
  };
  
  if (req.body) sanitize(req.body);
  if (req.query) sanitize(req.query);
  if (req.params) sanitize(req.params);
  
  next();
};

module.exports = {
  validate,
  validateAvailability,
  validateTemplate,
  validateAssignmentPreview,
  sanitizeInput
};