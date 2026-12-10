const { isEligible, daysUntilEligible, cooldownCutoff, daysSince } = require('../src/utils/eligibility');

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-10T12:00:00Z');
const daysAgo = (n) => new Date(now.getTime() - n * DAY);

describe('donation cooldown (90 days)', () => {
  afterEach(() => delete process.env.DONATION_COOLDOWN_DAYS);

  test('a donor who never donated is eligible', () => {
    expect(isEligible(undefined, now)).toBe(true);
    expect(isEligible(null, now)).toBe(true);
  });

  test('89 days ago is NOT eligible, 1 day remaining', () => {
    expect(isEligible(daysAgo(89), now)).toBe(false);
    expect(daysUntilEligible(daysAgo(89), now)).toBe(1);
  });

  test('exactly 90 days ago IS eligible', () => {
    expect(isEligible(daysAgo(90), now)).toBe(true);
    expect(daysUntilEligible(daysAgo(90), now)).toBe(0);
  });

  test('yesterday leaves about 89 days', () => {
    expect(daysUntilEligible(daysAgo(1), now)).toBe(89);
  });

  test('the cooldown length can be configured', () => {
    process.env.DONATION_COOLDOWN_DAYS = '56';
    expect(isEligible(daysAgo(60), now)).toBe(true);
    expect(cooldownCutoff(now).getTime()).toBe(now.getTime() - 56 * DAY);
  });

  test('daysSince', () => {
    expect(daysSince(daysAgo(10), now)).toBe(10);
    expect(daysSince(undefined, now)).toBeNull();
  });
});
