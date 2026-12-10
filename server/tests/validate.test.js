const { validateBody, rules } = require('../src/utils/validate');

const run = (spec, body) => {
  const req = { body };
  let error;
  validateBody(spec)(req, {}, (e) => { error = e; });
  return { req, error };
};

describe('validateBody', () => {
  test('cleans and accepts valid data', () => {
    const { req, error } = run(
      { email: { type: 'email', required: true }, units: { type: 'number', integer: true, min: 1, max: 10 } },
      { email: '  Aashi@Example.COM ', units: '3' }
    );
    expect(error).toBeUndefined();
    expect(req.body).toEqual({ email: 'aashi@example.com', units: 3 });
  });

  test('reports every problem with its field', () => {
    const { error } = run(
      { email: { type: 'email', required: true }, password: { type: 'password', required: true }, bloodGroup: rules.bloodGroup(true) },
      { email: 'nope', password: 'short', bloodGroup: 'Z+' }
    );
    expect(error.statusCode).toBe(400);
    expect(error.errors.map((e) => e.field).sort()).toEqual(['bloodGroup', 'email', 'password']);
  });

  test('required fields are enforced', () => {
    const { error } = run({ hospital: { type: 'string', required: true, label: 'Hospital' } }, {});
    expect(error.errors[0].message).toBe('Hospital is required');
  });

  test('future dates are rejected when notFuture is set', () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    const { error } = run({ last: { type: 'date', notFuture: true, label: 'Last donation date' } }, { last: future });
    expect(error.errors[0].message).toMatch(/cannot be in the future/);
  });

  test('numbers outside the range and decimals are rejected', () => {
    expect(run({ units: { type: 'number', integer: true, min: 1, max: 10 } }, { units: 11 }).error).toBeDefined();
    expect(run({ units: { type: 'number', integer: true, min: 1, max: 10 } }, { units: 2.5 }).error).toBeDefined();
  });

  test('coordinates are range-checked', () => {
    expect(run({ lat: rules.latitude(true) }, { lat: 95 }).error).toBeDefined();
    expect(run({ lng: rules.longitude(true) }, { lng: 75.78 }).error).toBeUndefined();
  });

  test('unknown fields are dropped (no mass assignment)', () => {
    const { req } = run({ name: { type: 'string' } }, { name: 'Aashi', isAdmin: true });
    expect(req.body).toEqual({ name: 'Aashi' });
  });
});
