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

const { cooldownDays } = require('../src/utils/eligibility');

describe('cooldown boundary: day 89, 90 and 91 after donating', () => {
  afterEach(() => delete process.env.DONATION_COOLDOWN_DAYS);

  test.each([
    [89, false, 1],
    [90, true, 0],
    [91, true, 0],
  ])('donated %i days ago → eligible: %s, days left: %i', (n, eligible, left) => {
    expect(isEligible(daysAgo(n), now)).toBe(eligible);
    expect(daysUntilEligible(daysAgo(n), now)).toBe(left);
  });
});

describe('cooldown edge cases', () => {
  afterEach(() => delete process.env.DONATION_COOLDOWN_DAYS);

  test('90 days minus 1 ms is NOT eligible, and rounds up to 1 day left', () => {
    const justShort = new Date(now.getTime() - 90 * DAY + 1);
    expect(isEligible(justShort, now)).toBe(false);
    expect(daysUntilEligible(justShort, now)).toBe(1);
  });

  test('lastDonationDate given as an ISO string is parsed', () => {
    expect(isEligible(daysAgo(90).toISOString(), now)).toBe(true);
    expect(daysUntilEligible(daysAgo(90).toISOString(), now)).toBe(0);
    expect(isEligible(daysAgo(89).toISOString(), now)).toBe(false);
    expect(daysUntilEligible(daysAgo(89).toISOString(), now)).toBe(1);
  });

  test('a donor who never donated has 0 days until eligible', () => {
    expect(isEligible(undefined, now)).toBe(true);
    expect(daysUntilEligible(undefined, now)).toBe(0);
    expect(daysUntilEligible(null, now)).toBe(0);
  });
});

describe('DONATION_COOLDOWN_DAYS fallbacks', () => {
  afterEach(() => delete process.env.DONATION_COOLDOWN_DAYS);

  test("'0' falls back to the 90-day default (Number('0') is falsy)", () => {
    process.env.DONATION_COOLDOWN_DAYS = '0';
    expect(cooldownDays()).toBe(90);
    expect(cooldownCutoff(now).getTime()).toBe(now.getTime() - 90 * DAY);
    expect(isEligible(daysAgo(60), now)).toBe(false);
    expect(daysUntilEligible(daysAgo(60), now)).toBe(30);
  });

  test("non-numeric 'abc' falls back to the 90-day default (NaN is falsy)", () => {
    process.env.DONATION_COOLDOWN_DAYS = 'abc';
    expect(cooldownDays()).toBe(90);
    expect(cooldownCutoff(now).getTime()).toBe(now.getTime() - 90 * DAY);
    expect(isEligible(daysAgo(89), now)).toBe(false);
    expect(isEligible(daysAgo(90), now)).toBe(true);
  });

  test("negative '-5' falls back to 90, so the cutoff never moves into the future", () => {
    process.env.DONATION_COOLDOWN_DAYS = '-5';
    expect(cooldownDays()).toBe(90);
    expect(cooldownCutoff(now).getTime()).toBe(now.getTime() - 90 * DAY);
    expect(isEligible(daysAgo(10), now)).toBe(false);
    expect(isEligible(now, now)).toBe(false);
  });

  test("'Infinity' falls back to 90 instead of producing an invalid cutoff date", () => {
    process.env.DONATION_COOLDOWN_DAYS = 'Infinity';
    expect(cooldownDays()).toBe(90);
  });

  test('a positive value is still accepted', () => {
    process.env.DONATION_COOLDOWN_DAYS = '56';
    expect(cooldownDays()).toBe(56);
  });
});
