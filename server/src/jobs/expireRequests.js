// Background job: mark open requests whose deadline passed as "expired".
const cron = require('node-cron');
const Request = require('../models/Request');

const expireOldRequests = async () => {
  const result = await Request.updateMany({ status: 'open', neededBy: { $lte: new Date() } }, { $set: { status: 'expired' } });
  if (result.modifiedCount) console.log(`[job] expired ${result.modifiedCount} request(s)`);
  return result.modifiedCount;
};

const startExpiryJob = () => {
  expireOldRequests().catch((e) => console.error('[job] expiry failed:', e.message));
  // every 5 minutes
  cron.schedule('*/5 * * * *', () => {
    expireOldRequests().catch((e) => console.error('[job] expiry failed:', e.message));
  });
};

module.exports = { expireOldRequests, startExpiryJob };
