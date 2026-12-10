export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

// Same table as the server (used only to filter "compatible with me" in the browser)
const CAN_DONATE_TO = {
  'O-': BLOOD_GROUPS,
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};
export const canDonate = (donor, recipient) => Boolean(CAN_DONATE_TO[donor]?.includes(recipient));

export const URGENCY = {
  critical: { label: 'Critical', chip: 'chip-red', color: '#FF3B4E' },
  urgent: { label: 'Urgent', chip: 'chip-amber', color: '#FFC266' },
  planned: { label: 'Planned', chip: 'chip-green', color: '#3DDC97' },
};

const pad = (n) => String(n).padStart(2, '0');

export function timeLeft(neededBy, now = Date.now()) {
  const ms = new Date(neededBy).getTime() - now;
  if (ms <= 0) return { expired: true, label: 'Expired' };
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return { expired: false, label: d >= 1 ? `${d}d ${h}h` : `${pad(h)}:${pad(m)}:${pad(sec)}` };
}

export const getBrowserLocation = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is not supported by this browser'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => reject(new Error('Location permission was denied. Click the map to choose a place instead.')),
      { timeout: 10000 }
    );
  });

export const JAIPUR = { lat: 26.9124, lng: 75.7873 };
