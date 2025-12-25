const logger = require('../utils/logger');

/**
 * Global error handling middleware
 * Catches all errors and returns consistent JSON responses
 */
const errorHandler = (err, req, res, next) => {
  logger.error({
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;
  let details = null;

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
    details = err.errors;
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = 'File too large. Maximum size is 10MB';
  } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = 'Invalid file upload';
  } else if (err.message.includes('image format')) {
    statusCode = 415;
    message = 'Unsupported image format. Please upload JPEG, PNG, or TIFF images';
  }

  // Don't expose stack trace in production
  const response = {
    success: false,
    error: message,
    timestamp: new Date().toISOString(),
    path: req.path
  };

  // Add details if available
  if (details && process.env.NODE_ENV !== 'production') {
    response.details = details;
  }

  // Add stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;