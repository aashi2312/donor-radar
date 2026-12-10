const { toPoint, fromPoint, isValidLatLng } = require('../src/utils/geo');

describe('geo helpers', () => {
  test('toPoint stores [longitude, latitude] (the classic MongoDB gotcha)', () => {
    const p = toPoint(26.9124, 75.7873, 3);
    expect(p.type).toBe('Point');
    expect(p.coordinates).toEqual([75.787, 26.912]); // lng first, then lat
  });

  test('donor locations are rounded to about 1 km (2 decimals)', () => {
    expect(toPoint(26.91239, 75.78731, 2).coordinates).toEqual([75.79, 26.91]);
  });

  test('fromPoint reverses it', () => {
    expect(fromPoint({ type: 'Point', coordinates: [75.79, 26.91] })).toEqual({ lat: 26.91, lng: 75.79 });
    expect(fromPoint(undefined)).toBeNull();
  });

  test('invalid coordinates are rejected', () => {
    expect(isValidLatLng(91, 0)).toBe(false);
    expect(isValidLatLng(0, 181)).toBe(false);
    expect(isValidLatLng(NaN, 0)).toBe(false);
    expect(() => toPoint(100, 0)).toThrow();
  });
});
