# Donor Radar

> **Emergency blood donor finder built with the MERN stack.**
> Post an urgent blood request and the app finds compatible, eligible donors nearby, closest first.

- **Live demo / video:** `[ADD LINK HERE IF YOU RECORD ONE]`
- **Repository:** https://github.com/aashi2312/donor-radar

---

## 1. Project name and description

**Donor Radar** solves a real, time-critical problem: when a patient needs blood urgently, families
often search through phone calls and group chats. Donor Radar turns that into a structured workflow:

1. A requester posts a request (blood group, units, hospital, urgency, location).
2. The backend finds donors who are **blood-group compatible**, **available**, **outside the donation
   cooldown** and **near the hospital**, and ranks them by distance.
3. Matched donors are alerted (email and in-app). A donor accepts or declines.
4. Signed-in users see the patient name, hospital address and contact number before deciding; none of it appears on the public list or map. A donor's own phone reaches the requester once the donor accepts.

## 2. Features and functionality

| Area | What it does |
| --- | --- |
| Accounts | Register and log in with JWT authentication. Passwords are hashed with bcrypt. |
| Donor profile | Blood group, approximate area, last donation date, availability toggle, eligibility status. |
| Post request | Blood group, units (1-10), hospital, urgency (critical / urgent / planned), map location. |
| Live requests | Public list and map of open requests with live countdowns. Filters: all, critical, within 10 km, compatible with me. |
| Matching engine | Geospatial search (`$geoNear`) plus blood-compatibility matrix plus 90-day cooldown. Critical requests search 25 km, urgent 15 km, planned 10 km. |
| Responses | Donors accept or reject. Accepting is blocked if the blood group is incompatible or the donor is in the cooldown. A rejected request disappears for that donor. Pop-up messages confirm every action. |
| My requests / Accepted | Requesters see everything they posted, who accepted (with phone) and can mark fulfilled or cancel. Donors see the requests they accepted with the patient details. |
| Privacy by design | Patient name, hospital address and contact number are visible to signed-in users only, never on the public list or map. A donor's own phone reaches the requester only after the donor accepts. Donor locations are rounded to about 1 km and never shown on the map. Donors appear to others as "Rohan S.". |
| Lifecycle | Requester can mark a request fulfilled or cancel it. A background job expires requests that pass their deadline. |
| Home stats and insights | Open requests, ready donors by blood group, accepted vs declined responses, acceptance and fulfilment rate (MongoDB aggregations). |
| Safety | Input validation on every write, rate limiting on login and on posting requests, duplicate-request guard, helmet security headers. |

### Core user workflows

- **Requester:** register, post request, see ranked matches, see who accepted (with phone), mark fulfilled.
- **Donor:** register, complete profile (group, area), see requests near me, accept or decline.

## 3. Technologies used

- **MongoDB** (Atlas) with **Mongoose**: 2dsphere geospatial index, aggregation pipelines
- **Express.js** and **Node.js**: REST API
- **React** (Vite) with React Router
- **Leaflet / react-leaflet**: interactive map (free tiles, no API key)
- **JWT** and **bcryptjs**: authentication
- **Nodemailer**: email alerts (logs to console when SMTP is not configured)
- **node-cron**: background job that expires old requests
- **Jest** and **Supertest**: automated tests
- **helmet**, **cors**, **express-rate-limit**: security basics

## 4. Application architecture

```
donor-radar/
├── server/
│   ├── src/
│   │   ├── config/        database connection
│   │   ├── models/        User, Request (Mongoose schemas, 2dsphere indexes)
│   │   ├── routes/        URL -> controller mapping and per-route validation rules
│   │   ├── controllers/   request handlers (auth, donors, requests, stats)
│   │   ├── services/      matching engine, email
│   │   ├── middleware/    auth (JWT), error handler, rate limiting
│   │   ├── utils/         compatibility, eligibility, geo, validation, serializers
│   │   ├── jobs/          cron job that expires old requests
│   │   ├── app.js         Express app (no DB connection, easy to test)
│   │   └── index.js       connects the DB and starts the server
│   ├── scripts/seed.js    demo data (30 donors, 4 open requests)
│   └── tests/             Jest tests
├── client/
│   └── src/
│       ├── pages/         Home, LiveRequests, PostRequest, RequestDetail, Profile, Login, Register
│       ├── components/    Navbar, maps, cards, form fields, countdown
│       ├── api.js         one place that calls the backend
│       └── auth.jsx       login state (React context)
└── docs/CODE0_LOG.md      log of Code0 usage
```

**Request flow:** React page -> `api.js` -> Express route (validation) -> auth middleware -> controller
-> service (matching) -> Mongoose model -> MongoDB. Any error goes to the central error handler, which
returns consistent JSON: `{ success: false, message, errors? }`.

### Data model

- **User**: name, email (unique), password hash, phone, city, bloodGroup, isAvailable,
  lastDonationDate, `location` (GeoJSON Point, rounded).
- **Request**: requester (ref User), bloodGroup, units, hospital, city, urgency, neededBy, status
  (`open | fulfilled | expired | cancelled`), `location` (GeoJSON Point), `responses[]`
  (donor ref, accepted or declined).

### How matching works

```js
User.aggregate([
  { $geoNear: {
      near: hospitalPoint, distanceField: 'distanceMeters', maxDistance: radiusKm * 1000, spherical: true,
      query: {
        bloodGroup: { $in: compatibleDonorGroups },
        isAvailable: true,
        _id: { $ne: requesterId },
        $or: [{ lastDonationDate: null }, { lastDonationDate: { $lte: cooldownCutoff } }],
      } } },
  { $limit: 50 },
])
```

`$geoNear` uses the 2dsphere index, filters and sorts by distance in one stage.

### API overview

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | no | Create account |
| POST | `/api/auth/login` | no | Log in, receive JWT |
| GET | `/api/auth/me` | yes | Current user |
| PUT | `/api/donors/me` | yes | Update profile |
| PATCH | `/api/donors/me/availability` | yes | Toggle availability |
| GET | `/api/requests` | no | Open requests (`lat`, `lng`, `radiusKm`, `urgency`, `bloodGroup`) |
| POST | `/api/requests` | yes | Create request and alert donors |
| GET | `/api/requests/mine` | yes | My requests |
| GET | `/api/requests/incoming` | yes | Open requests near me that I can help with |
| GET | `/api/requests/:id` | yes | Details (owner also gets accepted donors with phone) |
| GET | `/api/requests/:id/matches` | yes (owner) | Ranked matched donors, no contact details |
| POST | `/api/requests/:id/respond` | yes | `{ action: 'accept' | 'decline' }` |
| PATCH | `/api/requests/:id/status` | yes (owner) | `fulfilled` or `cancelled` |
| GET | `/api/stats` | no | Home page numbers |
| GET | `/api/health` | no | Health check |

## 5. Setup and installation

**Requirements:** Node.js 20 or newer, Git, and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/aashi2312/donor-radar.git
cd donor-radar

# install both apps
npm run install:all
```

**Backend configuration:** copy `server/.env.example` to `server/.env` and fill it in:

```
PORT=5000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/donorradar?retryWrites=true&w=majority
JWT_SECRET=a-long-random-string
CLIENT_ORIGIN=http://localhost:5173
```

In Atlas, allow your IP under **Network Access**. Never commit `.env` (it is in `.gitignore`).

## 6. Instructions to run the application

Open two terminals in the project folder.

```bash
# 1) load demo data (60 donors around Jaipur, 4 open requests, past requests for the insights) - run once
npm run seed

# 2) terminal A: API on http://localhost:5000
npm run server

# 3) terminal B: web app on http://localhost:5173
npm run client
```

**Demo logins** (created by the seed, password `Password123!`):

- `demo@example.com` (requester with 4 open requests)
- 60 donors with name-based addresses such as `aarav.sharma1@example.com` (the seed prints a few
  you can use; `npm run seed:large` makes 300). Every 6th donor is in the cooldown and every 10th is
  unavailable, to show the rules working. All phone numbers are random 10-digit numbers.

**Run the tests:**

```bash
npm test
```

## 7. Screenshots / demonstration

> Add screenshots to `docs/screenshots/` and link them here before submitting:
>
> - `![Home](docs/screenshots/home.png)`
> - `![Live requests map](docs/screenshots/live-requests.png)`
> - `![Post request](docs/screenshots/post-request.png)`
> - `![Matched donors](docs/screenshots/request-detail.png)`
> - `![Donor profile](docs/screenshots/profile.png)`

## 8. AI development experience (Code0)

> **[FILL IN BEFORE SUBMITTING]** Write 1-2 honest paragraphs: how you used the Code0 VS Code
> extension during development, which parts of the project it helped with, and how you checked
> its output. Only describe what you actually did.

## 9. Code0 tasks

> **[FILL IN BEFORE SUBMITTING]** List 3-5 specific tasks, each with: the prompt, how Code0 helped,
> what you independently verified, and the final outcome. Use `docs/CODE0_LOG.md` as your notes.

## Testing and debugging

- **Automated (Jest, `npm test`):** blood-compatibility matrix, 90-day cooldown boundaries, GeoJSON
  coordinate order, request validation rules, the matching filter, and HTTP behaviour (health check,
  404s, malformed JSON, validation errors, missing/expired/garbage tokens).
- **Manual workflow test checklist:**
  1. Register a requester and a donor, then set the donor's blood group and area.
  2. Post a critical request, then confirm the donor appears in "Matched donors".
  3. Log in as the donor, accept, and confirm the requester now sees the donor's phone.
  4. Try to accept with an incompatible blood group, expecting a clear error.
  5. Set last donation to 10 days ago and try to accept, expecting a cooldown error.
  6. Post the same request twice, expecting a duplicate error.
  7. Mark the request fulfilled, then confirm it leaves the live list.
- **Bugs found while testing the running app, and fixed:**
  - The map showed an "API KEY REQUIRED" watermark and lagged, because the free map tiles I first chose started requiring a key. Switched to OpenStreetMap tiles and stopped the map redrawing on every refresh.
  - Pressing Decline only changed the button label. A declined request now disappears for that donor, on the server as well as in the page.
  - A requester could not find the request they had just posted. Added a "My requests" page and an "Accepted" page.
  - Buttons on the request details page did nothing visible. Added pop-up confirmations.
- **Pitfalls designed around:** GeoJSON `[longitude, latitude]` order is
  handled in one helper (`utils/geo.js`); an empty `coordinates` array made the 2dsphere index fail,
  fixed by storing `location` as a sub-document with `default: undefined`.

## Known limitations

- **Alerts are email and in-app only.** No SMS or push notifications, so a donor sees an alert only
  by email or after opening the app. Without SMTP settings, emails are printed to the server console.
- **Demo data is seeded.** A donor network needs real donors; the demo uses fake ones.
- **Not medical advice.** The 90-day cooldown and the compatibility table are simplified. Real
  eligibility depends on country rules, health screening and the blood bank. Always confirm with the
  hospital.
- **No identity or hospital verification,** so requests are not verified. Mitigations: login,
  rate limits, duplicate guard.
- **Location is approximate:** donors about 1 km, hospitals about 110 m; the requester picks the
  hospital point on the map (no address search).
- **Request expiry runs every 5 minutes,** so a request may show as open for a few minutes past its
  deadline in the database, though lists already hide it.
- **Single server process:** the cron job runs inside the API; with several servers it would run
  on each one.
- **Test coverage:** the automated tests cover the business logic and the HTTP layer; database
  queries are verified through the manual checklist above.

- **Map tiles come from the free public OpenStreetMap server,** which is fine for a demo but would
  need a paid or self-hosted tile provider in production.
- **Patient details are visible to every signed-in user,** so a stranger with an account could read
  them. A real system would add identity checks, or reveal the number only to verified donors.
- **No real-time updates:** the live list refreshes every 30 seconds instead of using WebSockets.
- **No automated tests against a real database:** the geo queries and the Mongoose models are
  checked through the manual checklist, not through integration tests.
- **Seeded phone numbers and emails are random demo values** (emails use `example.com`).

## License

MIT
