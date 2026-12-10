// Decide exactly which fields leave the API. Keeping this in one place is how we
// guarantee that private data (email, phone, exact location) is not leaked by accident.
const { fromPoint } = require('./geo');
const { cooldownDays, isEligible, daysUntilEligible, daysSince } = require('./eligibility');

const idOf = (doc) => String(doc._id || doc.id);

// The logged-in user's own profile
const userToPrivate = (u) => ({
  id: idOf(u),
  name: u.name,
  email: u.email,
  phone: u.phone || null,
  city: u.city || null,
  bloodGroup: u.bloodGroup || null,
  isAvailable: u.isAvailable,
  lastDonationDate: u.lastDonationDate || null,
  location: fromPoint(u.location),
  eligibility: {
    eligible: isEligible(u.lastDonationDate),
    daysUntilEligible: daysUntilEligible(u.lastDonationDate),
    cooldownDays: cooldownDays(),
  },
});

// "Rohan Sharma" -> "Rohan S."  (donors are not shown with full names to strangers)
const displayName = (name = '') => {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.` : first;
};

// A donor as seen by a requester in the match list: no email, no phone, no exact location
const donorToMatch = (d, responseStatus = 'pending') => ({
  id: idOf(d),
  displayName: displayName(d.name),
  bloodGroup: d.bloodGroup,
  distanceKm: d.distanceMeters !== undefined ? Number((d.distanceMeters / 1000).toFixed(1)) : null,
  daysSinceLastDonation: daysSince(d.lastDonationDate),
  responseStatus,
});

// A request as seen on the public list / map (no requester identity)
const requestToPublic = (r) => ({
  id: idOf(r),
  bloodGroup: r.bloodGroup,
  units: r.units,
  hospital: r.hospital,
  city: r.city || null,
  note: r.note || null,
  urgency: r.urgency,
  status: r.status,
  neededBy: r.neededBy,
  createdAt: r.createdAt,
  location: fromPoint(r.location),
  distanceKm: r.distanceMeters !== undefined ? Number((r.distanceMeters / 1000).toFixed(1)) : null,
  acceptedCount: (r.responses || []).filter((x) => x.status === 'accepted').length,
});

// Details of a request (patient, address, contact number).
// Donors need these to decide whether to help, so every SIGNED-IN user sees them before accepting.
// They are never part of the public list or map (requestToPublic) and never sent to visitors.
const requestDetailsFor = (r) => ({
  patientName: r.patientName || null,
  address: r.address || null,
  contactPhone: r.contactPhone || null,
});

module.exports = { requestDetailsFor, userToPrivate, donorToMatch, requestToPublic, displayName, idOf };
