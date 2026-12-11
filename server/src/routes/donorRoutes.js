const router = require('express').Router();
const { updateMe, setAvailability, markDonated } = require('../controllers/donorController');
const { protect } = require('../middleware/auth');
const { validateBody, rules } = require('../utils/validate');

router.use(protect);

router.put(
  '/me',
  validateBody({
    name: { type: 'string', min: 2, max: 60, label: 'Name' },
    phone: { type: 'phone' },
    city: { type: 'string', max: 60, label: 'City' },
    bloodGroup: rules.bloodGroup(false),
    isAvailable: { type: 'boolean', label: 'Availability' },
    lastDonationDate: { type: 'date', notFuture: true, label: 'Last donation date' },
    latitude: rules.latitude(false),
    longitude: rules.longitude(false),
  }),
  updateMe
);

router.patch('/me/availability', validateBody({ isAvailable: { type: 'boolean', required: true, label: 'Availability' } }), setAvailability);
router.patch('/me/donated', markDonated);

module.exports = router;
