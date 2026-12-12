# Donor Radar

> **Emergency blood donor finder built with the MERN stack.**
> Post an urgent blood request and the app finds compatible, eligible donors nearby, closest first.

- **Live demo / video:** [Watch the demo video (Google Drive)](https://drive.google.com/file/d/1kbg4M89bYRPtKLSLudRREppSrvDhLP-x/view?usp=sharing)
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

**Demo video:** [Watch the demo video (Google Drive)](https://drive.google.com/file/d/1kbg4M89bYRPtKLSLudRREppSrvDhLP-x/view?usp=sharing) (about 3.5 minutes: register, post a request, see matched donors,
accept as a donor, then check the results as the requester).

| Home | Network insights (MongoDB aggregations) |
| --- | --- |
| ![Home](docs/screenshots/app-home.png) | ![Network insights](docs/screenshots/app-home-insights.png) |

| Live requests (map, filters, countdowns) | Donor profile after "I donated today" |
| --- | --- |
| ![Live requests](docs/screenshots/app-live-requests.png) | ![Profile after donating](docs/screenshots/app-profile-after-donating.png) |

![Profile edit details with the approximate-area map](docs/screenshots/app-profile-edit-details.png)

| Post a request (blood group, hospital, urgency, map point) | Rest of the form and the "Alert nearby donors" button |
| --- | --- |
| ![Post request](docs/screenshots/app-post-request.png) | ![Post request form](docs/screenshots/app-post-request-form.png) |

| Live requests with Reject / I can donate / Details | My requests (requester view with patient details) |
| --- | --- |
| ![Live requests with reject](docs/screenshots/app-live-requests-reject.png) | ![My requests](docs/screenshots/app-my-requests.png) |

![Accepted page: who accepted my requests, and requests I accepted](docs/screenshots/app-accepted.png)

### How to demonstrate it yourself

After `npm run seed`, all demo accounts use the password `Password123!`.

1. **Home:** open http://localhost:5173 and look at the radar and the network insights.
2. **Post a request:** log in as `demo@example.com`, open *Post request*, choose a blood group, urgency
   and a hospital point on the map, then submit. The page shows the matched donors, closest first.
3. **Accept as a donor:** log in as one of the donors printed by the seed, open *My profile*, and
   accept or reject the request under "Requests near you". Patient details are visible before
   deciding.
4. **See the result:** log back in as the requester and open *My requests* and *Accepted* to see who
   said yes, with their phone number.
5. **Rules at work:** click "I donated today" and watch the 90-day cooldown start; try to accept
   another request and read the cooldown error.

## 8. AI development experience (Code0)

I used the Code0 extension inside VS Code after the first working version of the app existed. The
first version of the project (planning, folder structure and the initial code) was drafted with the
help of a general AI assistant (Claude). I then used Code0 as my tool inside the editor for four
specific jobs: understanding the matching engine, writing edge-case tests, fixing two bugs those
tests uncovered, and adding a new feature. I did not take its answers on trust. For each task I read
what it produced, ran the whole test suite myself, tried the behaviour in the running app, and
checked the result in git before committing. A few examples: I deliberately changed the cooldown
from 90 to 80 days to confirm that the new tests fail when the rule is broken, and I tested the new
button by hand because Code0 itself told me its automated test for it was weak.

Code0 was most useful for reading code ("explain this with line numbers"), for producing a lot of
boring but valuable test cases quickly, and because it shows a plan and a diff before it changes
anything. Its output still needed checking, which is why every task below has a "what I verified"
part. The full notes are in [`docs/CODE0_LOG.md`](docs/CODE0_LOG.md), and the raw test runs are in
[`docs/test-runs.txt`](docs/test-runs.txt).

## 9. Code0 tasks

| # | Task | What Code0 did | What I verified myself | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Understand the matching engine | Explained `findMatchingDonors`: `$geoNear`, `[longitude, latitude]`, the cooldown filter and the urgency radius, with line numbers. | Ran the app and checked that matched donors are sorted nearest first. | I can now explain the engine end to end. No code changed. |
| 2 | Edge-case tests | Added 93 tests for the day 89/90/91 cooldown boundary, never-donated donors and all 64 blood-group pairs. | Ran the full suite (139 passing) and broke the rule on purpose (90 to 80) to see the tests fail. | Kept all tests. Code0 also flagged three weaknesses in the source. |
| 3 | Fix the bugs found | Made `DONATION_COOLDOWN_DAYS` accept only positive finite numbers (negative and `Infinity` fall back to 90) and made `recipientGroupsFor` return a copy of the table. | Checked which files changed, searched for every use of `recipientGroupsFor`, and ran the full suite. | Kept both fixes. |
| 4 | "I donated today" feature | Planned and built a new `PATCH /api/donors/me/donated` endpoint, a Profile button with a toast, and a test. | Clicked through the feature in the running app; checked the cooldown, the date in the form and the request list. | Kept it. Code0 admitted its test is weak, so I checked the behaviour by hand. |

Details, the exact prompts and screenshots of each session are in
[`docs/CODE0_LOG.md`](docs/CODE0_LOG.md) and `docs/screenshots/code0-task*.png`.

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
- **`DONATION_COOLDOWN_DAYS=0` (or any invalid value) falls back to 90 days** on purpose, so a bad
  setting can never switch the cooldown off. This is covered by tests.
- **The "I donated today" test is weak:** it only checks that the endpoint rejects a request without a
  token (401). The date update itself was verified by hand in the browser, not by an automated test.

## License

MIT
