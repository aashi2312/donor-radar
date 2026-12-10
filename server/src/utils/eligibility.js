// Donation cooldown rule. Default is 90 days between whole-blood donations.
// This is a simplification: real rules vary by country and by person (see README limitations).
const DAY_MS = 24 * 60 * 60 * 1000;

const cooldownDays = () => Number(process.env.DONATION_COOLDOWN_DAYS) || 90;

// Donors who last donated on or before this date are eligible again.
const cooldownCutoff = (now = new Date()) => new Date(now.getTime() - cooldownDays() * DAY_MS);

const isEligible = (lastDonationDate, now = new Date()) =>
  !lastDonationDate || new Date(lastDonationDate) <= cooldownCutoff(now);

const daysUntilEligible = (lastDonationDate, now = new Date()) => {
  if (isEligible(lastDonationDate, now)) return 0;
  const eligibleOn = new Date(lastDonationDate).getTime() + cooldownDays() * DAY_MS;
  return Math.ceil((eligibleOn - now.getTime()) / DAY_MS);
};

const daysSince = (date, now = new Date()) =>
  date ? Math.floor((now.getTime() - new Date(date).getTime()) / DAY_MS) : null;

module.exports = { cooldownDays, cooldownCutoff, isEligible, daysUntilEligible, daysSince };
