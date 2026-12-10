const Request = require('../models/Request');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { cooldownCutoff } = require('../utils/eligibility');

// GET /api/stats - numbers for the home page
const getStats = asyncHandler(async (_req, res) => {
  const [openRequests, fulfilledRequests, donorsByGroup, responseCounts, requestsByStatus, totalDonors] = await Promise.all([
    Request.countDocuments({ status: 'open', neededBy: { $gt: new Date() } }),
    Request.countDocuments({ status: 'fulfilled' }),
    // Aggregation: ready-to-donate donors grouped by blood group
    User.aggregate([
      {
        $match: {
          isAvailable: true,
          bloodGroup: { $exists: true },
          location: { $exists: true },
          $or: [{ lastDonationDate: null }, { lastDonationDate: { $lte: cooldownCutoff() } }],
        },
      },
      { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    // Aggregation: how donors answered every request so far (accepted vs declined)
    Request.aggregate([
      { $unwind: '$responses' },
      { $group: { _id: '$responses.status', count: { $sum: 1 } } },
    ]),
    Request.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.countDocuments({ bloodGroup: { $exists: true } }),
  ]);

  const accepted = (responseCounts.find((r) => r._id === 'accepted') || {}).count || 0;
  const declined = (responseCounts.find((r) => r._id === 'declined') || {}).count || 0;
  const answered = accepted + declined;
  const outcome = Object.fromEntries(requestsByStatus.map((r) => [r._id, r.count]));
  const closed = (outcome.fulfilled || 0) + (outcome.expired || 0) + (outcome.cancelled || 0);

  const byGroup = Object.fromEntries(donorsByGroup.map((g) => [g._id, g.count]));
  const readyDonors = donorsByGroup.reduce((sum, g) => sum + g.count, 0);
  res.json({
    success: true, openRequests, fulfilledRequests, readyDonors, readyDonorsByGroup: byGroup, totalDonors,
    responses: { accepted, declined, acceptanceRate: answered ? Math.round((accepted / answered) * 100) : null },
    fulfillmentRate: closed ? Math.round(((outcome.fulfilled || 0) / closed) * 100) : null,
  });
});

module.exports = { getStats };
