const router = require('express').Router();
const c = require('../controllers/requestController');
const { protect } = require('../middleware/auth');
const { createRequestLimiter } = require('../middleware/rateLimit');
const { validateBody, rules } = require('../utils/validate');

// Public: the live list that powers the map
router.get('/', c.listRequests);

// Everything below needs a logged-in user
router.use(protect);

router.post(
  '/',
  createRequestLimiter,
  validateBody({
    bloodGroup: rules.bloodGroup(true),
    units: { type: 'number', required: true, integer: true, min: 1, max: 10, label: 'Units' },
    hospital: { type: 'string', required: true, min: 3, max: 120, label: 'Hospital' },
    city: { type: 'string', max: 60, label: 'City' },
    note: { type: 'string', max: 300, label: 'Note' },
    patientName: { type: 'string', required: true, min: 2, max: 80, label: 'Patient name' },
    contactPhone: { type: 'phone', required: true, label: 'Contact number' },
    address: { type: 'string', required: true, min: 5, max: 200, label: 'Hospital address' },
    urgency: { type: 'enum', values: ['critical', 'urgent', 'planned'], required: true, label: 'Urgency' },
    neededInHours: { type: 'number', integer: true, min: 1, max: 720, label: 'Needed within (hours)' },
    latitude: rules.latitude(true),
    longitude: rules.longitude(true),
  }),
  c.createRequest
);

// Fixed paths must come BEFORE "/:id" or they would be treated as an id.
router.get('/mine', c.myRequests);
router.get('/incoming', c.incomingRequests);
router.get('/my-responses', c.myResponses);
router.get('/accepted-by-me', c.acceptedByMe);

router.get('/:id', c.getRequest);
router.get('/:id/matches', c.getMatches);
router.post('/:id/respond', validateBody({ action: { type: 'enum', values: ['accept', 'decline'], required: true, label: 'Action' } }), c.respond);
router.patch('/:id/status', validateBody({ status: { type: 'enum', values: ['fulfilled', 'cancelled'], required: true, label: 'Status' } }), c.updateStatus);

module.exports = router;
