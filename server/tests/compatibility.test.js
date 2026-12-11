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

// Explicit ABO/Rh red-cell table, written by hand (NOT derived from CAN_DONATE_TO).
const ALL_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

const EXPECTED_RECIPIENTS = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

const EXPECTED_DONORS = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

const sorted = (arr) => [...arr].sort();

const MATRIX = ALL_GROUPS.flatMap((donor) =>
  ALL_GROUPS.map((recipient) => [donor, recipient, EXPECTED_RECIPIENTS[donor].includes(recipient)])
);

describe('full 8x8 compatibility matrix', () => {
  test('the module knows exactly the 8 ABO/Rh groups', () => {
    expect(sorted(BLOOD_GROUPS)).toEqual(sorted(ALL_GROUPS));
  });

  test('the hand-written tables are inverses of each other (sanity check of the test data)', () => {
    expect(MATRIX).toHaveLength(64);
    MATRIX.forEach(([donor, recipient, ok]) => {
      expect(EXPECTED_DONORS[recipient].includes(donor)).toBe(ok);
    });
  });

  test.each(MATRIX)('canDonate(%s → %s) is %s', (donor, recipient, expected) => {
    expect(canDonate(donor, recipient)).toBe(expected);
  });

  test.each(ALL_GROUPS)('recipientGroupsFor(%s) matches the table', (group) => {
    expect(sorted(recipientGroupsFor(group))).toEqual(sorted(EXPECTED_RECIPIENTS[group]));
  });

  test.each(ALL_GROUPS)('donorGroupsFor(%s) matches the table', (group) => {
    expect(sorted(donorGroupsFor(group))).toEqual(sorted(EXPECTED_DONORS[group]));
  });

  test('donorGroupsFor and recipientGroupsFor are consistent inverses', () => {
    ALL_GROUPS.forEach((donor) => {
      ALL_GROUPS.forEach((recipient) => {
        expect(donorGroupsFor(recipient).includes(donor)).toBe(
          recipientGroupsFor(donor).includes(recipient)
        );
      });
    });
  });
});

describe('unknown blood groups', () => {
  test('an unknown recipient cannot receive, even from O-', () => {
    expect(canDonate('O-', 'X+')).toBe(false);
  });

  test('recipientGroupsFor an unknown donor is empty', () => {
    expect(recipientGroupsFor('X+')).toEqual([]);
  });
});

describe('recipientGroupsFor returns a copy', () => {
  test('mutating the result does not change the compatibility table', () => {
    const list = recipientGroupsFor('A+');
    list.push('O-');
    list.sort().reverse();
    expect(recipientGroupsFor('A+')).toEqual(['A+', 'AB+']);
    expect(canDonate('A+', 'O-')).toBe(false);
  });

  test('each call returns a new array', () => {
    expect(recipientGroupsFor('O-')).not.toBe(recipientGroupsFor('O-'));
  });

  test('the empty fallback for an unknown group is not shared either', () => {
    recipientGroupsFor('X+').push('A+');
    expect(recipientGroupsFor('X+')).toEqual([]);
  });
});
