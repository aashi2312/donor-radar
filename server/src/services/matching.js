// The matching engine: given a blood request, find nearby donors who are
//   1. blood-group compatible,
//   2. available,
//   3. out of the donation cooldown,
// ranked by distance (closest first).
const User = require('../models/User');
const { donorGroupsFor } = require('../utils/compatibility');
const { cooldownCutoff } = require('../utils/eligibility');

const RADIUS_BY_URGENCY_KM = { critical: 25, urgent: 15, planned: 10 };
const radiusFor = (urgency) => RADIUS_BY_URGENCY_KM[urgency] || 10;

// Pure function (easy to unit test): builds the filter used inside $geoNear.
const buildDonorFilter = (request, now = new Date()) => ({
  bloodGroup: { $in: donorGroupsFor(request.bloodGroup) },
  isAvailable: true,
  _id: { $ne: request.requester },
  $or: [{ lastDonationDate: null }, { lastDonationDate: { $lte: cooldownCutoff(now) } }],
});

// $geoNear must be the FIRST stage of the pipeline and needs the 2dsphere index.
// It adds distanceMeters to each result and sorts by it.
const findMatchingDonors = async (request, { radiusKm, limit = 50 } = {}) => {
  const km = radiusKm || radiusFor(request.urgency);
  return User.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: Array.from(request.location.coordinates) },
        distanceField: 'distanceMeters',
        maxDistance: km * 1000,
        spherical: true,
        query: buildDonorFilter(request),
      },
    },
    { $limit: limit },
    { $project: { name: 1, email: 1, bloodGroup: 1, lastDonationDate: 1, distanceMeters: 1 } },
  ]);
};

module.exports = { findMatchingDonors, buildDonorFilter, radiusFor, RADIUS_BY_URGENCY_KM };
