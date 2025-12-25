const rateLimit = require('express-rate-limit');

/**
 * Rate limiter for API endpoints
 * Protects against DDoS and brute force attacks
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again after 15 minutes'
  },
  // Skip rate limiting for health checks
  skip: (req) => req.path === '/health',
  // Optional: Use Redis for distributed rate limiting
  // store: new RedisStore({ /* redis config */ })
});

/**
 * Stricter rate limiter for file uploads
 */
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // Limit to 20 uploads per 15 minutes
  message: {
    success: false,
    error: 'Too many uploads from this IP, please try again later'
  }
});

module.exports = {
  apiLimiter,
  uploadLimiter
};