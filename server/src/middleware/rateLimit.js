const { rateLimit } = require('express-rate-limit');

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

// Slows down password guessing
const authLimiter = make(15 * 60 * 1000, 30, 'Too many attempts. Try again in a few minutes.');
// Slows down fake or spam requests
const createRequestLimiter = make(60 * 60 * 1000, 10, 'You are posting too many requests. Try again later.');

module.exports = { authLimiter, createRequestLimiter };
