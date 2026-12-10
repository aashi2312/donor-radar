// GeoJSON helpers.
// IMPORTANT: MongoDB wants coordinates as [longitude, latitude] (x, y).
// Most people think "lat, lng", so this is the classic bug. All conversion lives here.

const roundTo = (n, decimals) => Number(Number(n).toFixed(decimals));

const isValidLatLng = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

// decimals: 2 is about 1.1 km (donors, privacy), 3 is about 110 m (hospitals, which are public places)
const toPoint = (lat, lng, decimals = 2) => {
  if (!isValidLatLng(lat, lng)) throw new Error('Invalid coordinates');
  return { type: 'Point', coordinates: [roundTo(lng, decimals), roundTo(lat, decimals)] };
};

const fromPoint = (point) =>
  point && Array.isArray(point.coordinates) && point.coordinates.length === 2
    ? { lat: point.coordinates[1], lng: point.coordinates[0] }
    : null;

module.exports = { isValidLatLng, toPoint, fromPoint, roundTo };
