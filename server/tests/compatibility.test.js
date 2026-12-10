const { BLOOD_GROUPS, canDonate, donorGroupsFor, recipientGroupsFor } = require('../src/utils/compatibility');

describe('blood compatibility', () => {
  test('O- is the universal donor', () => {
    BLOOD_GROUPS.forEach((g) => expect(canDonate('O-', g)).toBe(true));
  });

  test('AB+ is the universal recipient', () => {
    expect(donorGroupsFor('AB+').sort()).toEqual([...BLOOD_GROUPS].sort());
  });

  test('AB+ can only donate to AB+', () => {
    expect(recipientGroupsFor('AB+')).toEqual(['AB+']);
  });

  test('O- patients can only receive from O-', () => {
    expect(donorGroupsFor('O-')).toEqual(['O-']);
  });

  test('A+ patients can receive from O-, O+, A-, A+', () => {
    expect(donorGroupsFor('A+').sort()).toEqual(['A+', 'A-', 'O+', 'O-']);
  });

  test('B+ cannot donate to A+', () => {
    expect(canDonate('B+', 'A+')).toBe(false);
  });

  test('unknown groups are rejected', () => {
    expect(canDonate('X+', 'A+')).toBe(false);
  });
});
