const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { toPoint } = require('../utils/geo');
const { userToPrivate } = require('../utils/serializers');

// PUT /api/donors/me  - update donor profile
const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, city, bloodGroup, isAvailable, lastDonationDate, latitude, longitude } = req.body;
  const user = req.user;

  if ((latitude === undefined) !== (longitude === undefined)) {
    throw new AppError('Provide both latitude and longitude, or neither', 400);
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (city !== undefined) user.city = city;
  if (bloodGroup !== undefined) user.bloodGroup = bloodGroup;
  if (isAvailable !== undefined) user.isAvailable = isAvailable;
  if (lastDonationDate !== undefined) user.lastDonationDate = lastDonationDate;
  if (latitude !== undefined) user.location = toPoint(latitude, longitude, 2); // rounded to about 1 km for privacy

  await user.save();
  res.json({ success: true, user: userToPrivate(user) });
});

// PATCH /api/donors/me/availability
const setAvailability = asyncHandler(async (req, res) => {
  req.user.isAvailable = req.body.isAvailable;
  await req.user.save();
  res.json({ success: true, user: userToPrivate(req.user) });
});

// PATCH /api/donors/me/donated  - record a donation made today (starts the cooldown)
const markDonated = asyncHandler(async (req, res) => {
  req.user.lastDonationDate = new Date();
  await req.user.save();
  res.json({ success: true, user: userToPrivate(req.user) });
});

module.exports = { updateMe, setAvailability, markDonated };
