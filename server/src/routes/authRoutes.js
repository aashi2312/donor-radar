const router = require('express').Router();
const { register, login, me } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const { validateBody, rules } = require('../utils/validate');

router.post(
  '/register',
  authLimiter,
  validateBody({
    name: { type: 'string', required: true, min: 2, max: 60, label: 'Name' },
    email: { type: 'email', required: true },
    password: { type: 'password', required: true },
    phone: { type: 'phone' },
    city: { type: 'string', max: 60, label: 'City' },
    bloodGroup: rules.bloodGroup(false),
    latitude: rules.latitude(false),
    longitude: rules.longitude(false),
    lastDonationDate: { type: 'date', notFuture: true, label: 'Last donation date' },
  }),
  register
);

router.post(
  '/login',
  authLimiter,
  validateBody({
    email: { type: 'email', required: true },
    password: { type: 'string', required: true, label: 'Password' },
  }),
  login
);

router.get('/me', protect, me);

module.exports = router;
