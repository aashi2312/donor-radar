const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// Requires "Authorization: Bearer <token>". Loads the user onto req.user.
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError('Please log in to continue', 401);

  if (!process.env.JWT_SECRET) throw new AppError('Server is missing JWT_SECRET', 500);
  const payload = jwt.verify(token, process.env.JWT_SECRET); // throws on bad/expired token -> 401 in error handler
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError('This account no longer exists', 401);

  req.user = user;
  next();
});

module.exports = { protect, signToken };
