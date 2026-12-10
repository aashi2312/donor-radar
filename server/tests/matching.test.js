const mongoose = require('mongoose');
const { buildDonorFilter, radiusFor } = require('../src/services/matching');

describe('matching filter', () => {
  const requester = new mongoose.Types.ObjectId();
  const now = new Date('2026-12-10T12:00:00Z');

  test('only compatible blood groups are searched (A+ patient)', () => {
    const f = buildDonorFilter({ bloodGroup: 'A+', requester }, now);
    expect(f.bloodGroup.$in.sort()).toEqual(['A+', 'A-', 'O+', 'O-']);
  });

  test('only available donors, never the requester themselves', () => {
    const f = buildDonorFilter({ bloodGroup: 'B+', requester }, now);
    expect(f.isAvailable).toBe(true);
    expect(f._id).toEqual({ $ne: requester });
  });

  test('cooldown: never donated OR last donation on or before the cutoff', () => {
    const f = buildDonorFilter({ bloodGroup: 'B+', requester }, now);
    const cutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    expect(f.$or).toEqual([{ lastDonationDate: null }, { lastDonationDate: { $lte: cutoff } }]);
  });

  test('critical requests search a wider radius', () => {
    expect(radiusFor('critical')).toBeGreaterThan(radiusFor('urgent'));
    expect(radiusFor('urgent')).toBeGreaterThan(radiusFor('planned'));
  });
});
