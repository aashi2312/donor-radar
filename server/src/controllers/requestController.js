const mongoose = require('mongoose');
const Request = require('../models/Request');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { toPoint } = require('../utils/geo');
const { BLOOD_GROUPS, canDonate, recipientGroupsFor } = require('../utils/compatibility');
const { isEligible, daysUntilEligible } = require('../utils/eligibility');
const { requestToPublic, requestDetailsFor, donorToMatch, displayName, idOf } = require('../utils/serializers');
const { findMatchingDonors } = require('../services/matching');
const { sendMail } = require('../services/email');

const HOURS_BY_URGENCY = { critical: 3, urgent: 12, planned: 72 };
const HOUR_MS = 60 * 60 * 1000;
const clampKm = (v, fallback, max = 50) => Math.min(Math.max(Number(v) || fallback, 1), max);

const loadRequest = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid request id', 400);
  const request = await Request.findById(id);
  if (!request) throw new AppError('Request not found', 404);
  return request;
};

const isOpen = (r) => r.status === 'open' && r.neededBy > new Date();

// POST /api/requests
const createRequest = asyncHandler(async (req, res) => {
  const { bloodGroup, units, hospital, city, note, urgency, neededInHours, latitude, longitude, patientName, contactPhone, address } = req.body;

  // Duplicate guard: same person, same blood group, same hospital, still open
  const duplicate = await Request.findOne({
    requester: req.user._id,
    bloodGroup,
    hospital,
    status: 'open',
    neededBy: { $gt: new Date() },
  });
  if (duplicate) throw new AppError('You already have an open request for this blood group at this hospital', 409);

  const hours = neededInHours || HOURS_BY_URGENCY[urgency];
  const request = await Request.create({
    requester: req.user._id,
    bloodGroup,
    units,
    hospital,
    city,
    note,
    patientName,
    contactPhone,
    address,
    urgency,
    neededBy: new Date(Date.now() + hours * HOUR_MS),
    location: toPoint(latitude, longitude, 3), // hospital area (about 110 m)
  });

  const donors = await findMatchingDonors(request);

  // Alert the closest donors by email (fire and forget; failures are logged, never thrown)
  donors.slice(0, 20).forEach((d) =>
    sendMail({
      to: d.email,
      subject: `${request.urgency.toUpperCase()}: ${request.bloodGroup} blood needed near you`,
      text:
        `Hi ${displayName(d.name)},\n\n` +
        `${request.units} unit(s) of ${request.bloodGroup} blood are needed at ${request.hospital}` +
        `${request.city ? `, ${request.city}` : ''}. You are about ${(d.distanceMeters / 1000).toFixed(1)} km away.\n` +
        `Log in to Donor Radar to accept or decline. `,
    })
  );

  res.status(201).json({ success: true, request: requestToPublic(request), matchedDonors: donors.length });
});

// GET /api/requests?lat=&lng=&radiusKm=&urgency=&bloodGroup=   (public list for the map)
const listRequests = asyncHandler(async (req, res) => {
  const { lat, lng, radiusKm, urgency, bloodGroup } = req.query;
  const filter = { status: 'open', neededBy: { $gt: new Date() } };
  if (['critical', 'urgent', 'planned'].includes(urgency)) filter.urgency = urgency;
  if (BLOOD_GROUPS.includes(bloodGroup)) filter.bloodGroup = bloodGroup; // whitelist: never trust raw query values

  const hasCoords = lat !== undefined && lng !== undefined && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  let requests;
  if (hasCoords) {
    requests = await Request.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [Number(lng), Number(lat)] }, // [lng, lat]
          distanceField: 'distanceMeters',
          maxDistance: clampKm(radiusKm, 25) * 1000,
          spherical: true,
          query: filter,
        },
      },
      { $limit: 100 },
    ]);
  } else {
    requests = await Request.find(filter).sort({ neededBy: 1 }).limit(100).lean();
  }

  res.json({ success: true, count: requests.length, requests: requests.map(requestToPublic) });
});

// GET /api/requests/mine
// Requests I posted, with the donors who said yes (name + phone are shared on accept)
const myRequests = asyncHandler(async (req, res) => {
  const requests = await Request.find({ requester: req.user._id })
    .sort({ createdAt: -1 }).limit(50)
    .populate('responses.donor', 'name phone bloodGroup city')
    .lean();
  res.json({
    success: true,
    requests: requests.map((r) => ({
      ...requestToPublic(r),
      details: requestDetailsFor(r),
      declinedCount: r.responses.filter((x) => x.status === 'declined').length,
      acceptedDonors: r.responses
        .filter((x) => x.status === 'accepted' && x.donor)
        .map((x) => ({ id: idOf(x.donor), name: x.donor.name, phone: x.donor.phone || null, bloodGroup: x.donor.bloodGroup, city: x.donor.city || null, respondedAt: x.respondedAt })),
    })),
  });
});

// GET /api/requests/accepted-by-me - requests I said yes to, with the details I need to help
const acceptedByMe = asyncHandler(async (req, res) => {
  const requests = await Request.find({ responses: { $elemMatch: { donor: req.user._id, status: 'accepted' } } })
    .sort({ neededBy: 1 }).limit(50).lean();
  res.json({ success: true, requests: requests.map((r) => ({ ...requestToPublic(r), details: requestDetailsFor(r) })) });
});

// GET /api/requests/incoming?radiusKm=  - open requests near ME that I could help with
const incomingRequests = asyncHandler(async (req, res) => {
  const donor = req.user;
  if (!donor.bloodGroup || !donor.location) {
    return res.json({ success: true, profileComplete: false, requests: [] });
  }

  const requests = await Request.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: Array.from(donor.location.coordinates) },
        distanceField: 'distanceMeters',
        maxDistance: clampKm(req.query.radiusKm, 25) * 1000,
        spherical: true,
        query: {
          status: 'open',
          neededBy: { $gt: new Date() },
          bloodGroup: { $in: recipientGroupsFor(donor.bloodGroup) },
          requester: { $ne: donor._id },
          // a request the donor declined should not come back
          responses: { $not: { $elemMatch: { donor: donor._id, status: 'declined' } } },
        },
      },
    },
    { $limit: 50 },
  ]);

  const eligible = isEligible(donor.lastDonationDate);
  res.json({
    success: true,
    profileComplete: true,
    eligible,
    daysUntilEligible: daysUntilEligible(donor.lastDonationDate),
    requests: requests.map((r) => {
      const mine = (r.responses || []).find((x) => String(x.donor) === String(donor._id));
      return { ...requestToPublic(r), details: requestDetailsFor(r), myResponse: mine ? mine.status : null };
    }),
  });
});

// GET /api/requests/:id   (logged in). The requester also sees responses; phone only for accepted donors.
const getRequest = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  const payload = requestToPublic(request);
  const isOwner = String(request.requester) === String(req.user._id);
  const mine = request.responses.find((x) => String(x.donor) === String(req.user._id));
  const myResponse = mine ? mine.status : null;
  const details = requestDetailsFor(request);

  if (!isOwner) return res.json({ success: true, request: payload, isOwner: false, myResponse, details });

  const acceptedIds = request.responses.filter((r) => r.status === 'accepted').map((r) => r.donor);
  const donors = await User.find({ _id: { $in: acceptedIds } }).select('name phone bloodGroup city');
  const byId = new Map(donors.map((d) => [idOf(d), d]));

  const acceptedDonors = acceptedIds
    .map((id) => byId.get(String(id)))
    .filter(Boolean)
    .map((d) => ({ id: idOf(d), name: d.name, phone: d.phone || null, bloodGroup: d.bloodGroup, city: d.city || null }));

  res.json({ success: true, request: payload, isOwner: true, myResponse, details, acceptedDonors });
});

// GET /api/requests/:id/matches  (requester only) - ranked donor list, no contact details
const getMatches = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  if (String(request.requester) !== String(req.user._id)) throw new AppError('Only the requester can see matches', 403);

  const donors = await findMatchingDonors(request, req.query.radiusKm ? { radiusKm: clampKm(req.query.radiusKm, 10) } : {});
  const statusByDonor = new Map(request.responses.map((r) => [String(r.donor), r.status]));

  res.json({
    success: true,
    count: donors.length,
    matches: donors.map((d) => donorToMatch(d, statusByDonor.get(idOf(d)) || 'pending')),
  });
});

// POST /api/requests/:id/respond  { action: 'accept' | 'decline' }
const respond = asyncHandler(async (req, res) => {
  const { action } = req.body;
  const donor = req.user;
  const request = await loadRequest(req.params.id);

  if (String(request.requester) === String(donor._id)) throw new AppError('You cannot respond to your own request', 400);
  if (!isOpen(request)) throw new AppError('This request is no longer open', 409);

  if (action === 'accept') {
    if (!donor.bloodGroup || !donor.location) {
      throw new AppError('Complete your donor profile (blood group and location) first', 400);
    }
    if (!canDonate(donor.bloodGroup, request.bloodGroup)) {
      throw new AppError(`${donor.bloodGroup} blood cannot be given to a ${request.bloodGroup} patient`, 403);
    }
    if (!isEligible(donor.lastDonationDate)) {
      throw new AppError(`You are in the donation cooldown for ${daysUntilEligible(donor.lastDonationDate)} more day(s)`, 403);
    }
  }

  const status = action === 'accept' ? 'accepted' : 'declined';
  const existing = request.responses.find((r) => String(r.donor) === String(donor._id));
  if (existing) {
    existing.status = status;
    existing.respondedAt = new Date();
  } else {
    request.responses.push({ donor: donor._id, status });
  }
  await request.save();

  if (status === 'accepted') {
    const requester = await User.findById(request.requester).select('name email');
    if (requester) {
      sendMail({
        to: requester.email,
        subject: `A donor accepted your ${request.bloodGroup} request`,
        text: `${displayName(donor.name)} can donate for your request at ${request.hospital}. Open Donor Radar to see their contact details.`,
      });
    }
  }

  res.json({ success: true, myResponse: status, request: requestToPublic(request) });
});

// GET /api/requests/my-responses - which requests I already accepted or declined
const myResponses = asyncHandler(async (req, res) => {
  const rows = await Request.find({ 'responses.donor': req.user._id }).select('responses').lean();
  const accepted = [];
  const declined = [];
  rows.forEach((r) => {
    const mine = r.responses.find((x) => String(x.donor) === String(req.user._id));
    if (mine) (mine.status === 'accepted' ? accepted : declined).push(String(r._id));
  });
  res.json({ success: true, accepted, declined });
});

// PATCH /api/requests/:id/status  { status: 'fulfilled' | 'cancelled' }  (requester only)
const updateStatus = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  if (String(request.requester) !== String(req.user._id)) throw new AppError('Only the requester can change this request', 403);
  if (request.status !== 'open') throw new AppError(`This request is already ${request.status}`, 409);

  request.status = req.body.status;
  await request.save();
  res.json({ success: true, request: requestToPublic(request) });
});

module.exports = { createRequest, listRequests, myRequests, incomingRequests, getRequest, getMatches, respond, updateStatus, myResponses, acceptedByMe, HOURS_BY_URGENCY };
