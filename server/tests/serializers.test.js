const { requestDetailsFor, displayName } = require('../src/utils/serializers');

const req = { patientName: 'Ramesh Kumar', contactPhone: '+919000000001', address: 'JLN Marg, Jaipur' };

describe('requestDetailsFor', () => {
  test('returns patient name, address and contact number for signed-in users', () => {
    expect(requestDetailsFor(req)).toEqual({ patientName: 'Ramesh Kumar', address: 'JLN Marg, Jaipur', contactPhone: '+919000000001' });
  });

  test('old requests without details do not crash', () => {
    expect(requestDetailsFor({})).toEqual({ patientName: null, address: null, contactPhone: null });
  });
});

describe('donor privacy', () => {
  test('donors are shown to others as "First L."', () => {
    expect(displayName('Rohan Sharma')).toBe('Rohan S.');
  });
});
