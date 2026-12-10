// Fills the database with demo data so the map and matching have something to show.
// Run:  npm run seed        (safe to run again: it replaces only the seeded demo data)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Request = require('../src/models/Request');
const { toPoint } = require('../src/utils/geo');
const { BLOOD_GROUPS } = require('../src/utils/compatibility');

// example.com is reserved for documentation, so these addresses can never reach a real person
const SEED_DOMAIN = '@example.com';
const OLD_SEED_DOMAIN = '@seed.donorradar.dev'; // removed on re-seed
const isSeedEmail = new RegExp(`(${[SEED_DOMAIN, OLD_SEED_DOMAIN].map((d) => d.replace(/\./g, '\\.')).join('|')})$`);
const DEMO_PASSWORD = 'Password123!';
const CENTER = { lat: 26.9124, lng: 75.7873 }; // Jaipur
// npm run seed -- --donors=300   (default 30)
const arg = process.argv.find((a) => a.startsWith('--donors='));
const DONOR_COUNT = Math.min(Math.max(parseInt(arg?.split('=')[1], 10) || 60, 1), 2000);

// Small deterministic random generator so every run produces the same data
let seedState = 42;
const rand = () => {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const FIRST = ['Aarav', 'Diya', 'Rohan', 'Ananya', 'Vikram', 'Isha', 'Kabir', 'Meera', 'Arjun', 'Sana', 'Rahul', 'Priya', 'Nikhil', 'Tara', 'Dev', 'Kavya', 'Yash', 'Neha', 'Aditya', 'Pooja', 'Harsh', 'Simran', 'Manav', 'Riya', 'Karan', 'Shreya', 'Ayaan', 'Naina', 'Vivek', 'Ishita'];
const LAST = ['Sharma', 'Verma', 'Gupta', 'Singh', 'Mehta', 'Jain', 'Khan', 'Bansal', 'Rathore', 'Agarwal', 'Saini', 'Chauhan', 'Meena', 'Joshi', 'Soni', 'Pareek', 'Shekhawat', 'Goyal'];
// Random 10-digit mobile number starting with 9, 8 or 7 (random, not taken from real people)
const randomPhone = () => `${pick(['9', '8', '7'])}${String(Math.floor(rand() * 1e9)).padStart(9, '0')}`;
// Rough real-world mix: O+ and B+ most common
const GROUP_POOL = ['O+', 'O+', 'O+', 'B+', 'B+', 'B+', 'A+', 'A+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
const jitter = (km) => (rand() - 0.5) * 2 * (km / 111); // km -> degrees (approx)

// Approximate hospital locations around Jaipur (for demo only)
const HOSPITALS = [
  { name: 'SMS Hospital', lat: 26.9055, lng: 75.8147, group: 'B+', urgency: 'critical', hours: 3, units: 2 },
  { name: 'Fortis Escorts Hospital', lat: 26.8523, lng: 75.8081, group: 'O-', urgency: 'urgent', hours: 10, units: 1 },
  { name: 'Narayana Multispeciality Hospital', lat: 26.8467, lng: 75.7706, group: 'A+', urgency: 'planned', hours: 60, units: 3 },
  { name: 'Mahatma Gandhi Hospital', lat: 26.8105, lng: 75.8136, group: 'AB+', urgency: 'urgent', hours: 14, units: 1 },
];

(async () => {
  await connectDB();

  const oldUsers = await User.find({ email: isSeedEmail }).select('_id');
  await Request.deleteMany({ requester: { $in: oldUsers.map((u) => u._id) } });
  await User.deleteMany({ _id: { $in: oldUsers.map((u) => u._id) } });
  await User.syncIndexes(); // make sure the 2dsphere index exists
  await Request.syncIndexes();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const donors = Array.from({ length: DONOR_COUNT }, (_, i) => {
    const n = i + 1;
    const inCooldown = n % 6 === 0; // every 6th donor donated recently
    const first = pick(FIRST);
    const last = pick(LAST);
    return {
      name: `${first} ${last}`,
      email: `${first}.${last}${n}${SEED_DOMAIN}`.toLowerCase(), // unique because of the number n
      password: passwordHash,
      phone: randomPhone(),
      city: 'Jaipur',
      bloodGroup: GROUP_POOL[i % GROUP_POOL.length],
      isAvailable: n % 10 !== 0, // every 10th donor is switched off
      lastDonationDate: inCooldown ? daysAgo(20 + (n % 40)) : rand() > 0.4 ? daysAgo(100 + Math.floor(rand() * 300)) : undefined,
      location: toPoint(CENTER.lat + jitter(14), CENTER.lng + jitter(14), 2),
    };
  });

  const demo = {
    name: 'Demo Requester',
    email: `demo${SEED_DOMAIN}`,
    password: passwordHash,
    phone: '9876500001',
    city: 'Jaipur',
    bloodGroup: 'O+',
    location: toPoint(CENTER.lat, CENTER.lng, 2),
  };

  const created = await User.insertMany([demo, ...donors]);
  const requester = created[0];

  await Request.insertMany(
    HOSPITALS.map((h) => ({
      requester: requester._id,
      bloodGroup: h.group,
      units: h.units,
      hospital: h.name,
      city: 'Jaipur',
      urgency: h.urgency,
      patientName: ['Ramesh Kumar', 'Sunita Devi', 'Mohit Saini', 'Kavita Sharma'][HOSPITALS.indexOf(h) % 4],
      contactPhone: ['9414012345', '8696054321', '9829076543', '7878123456'][HOSPITALS.indexOf(h) % 4],
      address: `${h.name}, Jaipur, Rajasthan`,
      neededBy: new Date(Date.now() + h.hours * 60 * 60 * 1000),
      location: toPoint(h.lat, h.lng, 3),
    }))
  );

  // Past requests with donor responses, so the insights (accepted vs declined) have data
  const donorDocs = created.slice(1);
  const history = Array.from({ length: Math.min(60, Math.max(10, Math.round(DONOR_COUNT / 3))) }, (_, i) => {
    const h = HOSPITALS[i % HOSPITALS.length];
    const group = pick(GROUP_POOL);
    const asked = Array.from({ length: 3 + Math.floor(rand() * 6) }, () => pick(donorDocs));
    const responses = [...new Map(asked.map((d) => [String(d._id), d])).values()].map((d) => ({
      donor: d._id,
      status: rand() < 0.62 ? 'accepted' : 'declined',
      respondedAt: daysAgo(1 + Math.floor(rand() * 40)),
    }));
    const anyYes = responses.some((r) => r.status === 'accepted');
    const status = anyYes && rand() < 0.75 ? 'fulfilled' : pick(['expired', 'cancelled']);
    return {
      requester: requester._id, bloodGroup: group, units: 1 + Math.floor(rand() * 3), hospital: h.name, city: 'Jaipur',
      urgency: pick(['critical', 'urgent', 'planned']), status,
      neededBy: daysAgo(1 + Math.floor(rand() * 40)),
      location: toPoint(h.lat, h.lng, 3), responses,
    };
  });
  await Request.insertMany(history, { validateBeforeSave: false });

  console.log(`Seeded ${donors.length} donors, 1 demo account, ${HOSPITALS.length} open and ${history.length} past requests.`);
  console.log(`\nPassword for every seeded account: ${DEMO_PASSWORD}`);
  console.log(`Demo requester: demo${SEED_DOMAIN}`);
  console.log('Some donor accounts you can log in with:');
  donors.slice(0, 8).forEach((d) => console.log(`  ${d.email.padEnd(34)} ${d.bloodGroup.padEnd(4)} ${d.phone}`));
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
