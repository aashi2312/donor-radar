const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');
const { toPoint, isValidLatLng } = require('../utils/geo');
const { userToPrivate } = require('../utils/serializers');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, city, bloodGroup, latitude, longitude, lastDonationDate } = req.body;

  if ((latitude === undefined) !== (longitude === undefined)) {
    throw new AppError('Provide both latitude and longitude, or neither', 400);
  }
  if (await User.exists({ email })) throw new AppError('An account with this email already exists', 409);

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    phone,
    city,
    bloodGroup,
    lastDonationDate,
    ...(latitude !== undefined && isValidLatLng(latitude, longitude) ? { location: toPoint(latitude, longitude, 2) } : {}),
  });

  res.status(201).json({ success: true, token: signToken(user._id), user: userToPrivate(user) });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  // Same message for "no such user" and "wrong password" so attackers can't probe which emails exist.
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new AppError('Invalid email or password', 401);

  res.json({ success: true, token: signToken(user._id), user: userToPrivate(user) });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: userToPrivate(req.user) });
});

module.exports = { register, login, me };
