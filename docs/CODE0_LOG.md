# Code0 usage log

This is a record of the development tasks where I used the Code0 VS Code extension on Donor Radar.
For each task I note the prompt I gave it, how it helped, what I checked myself, and the outcome.

### Task 1: Understanding the matching engine
- **Prompt given to Code0:** "Read server/src/services/matching.js and server/src/utils/compatibility.js. Explain step by step how findMatchingDonors works: the $geoNear stage, why coordinates are [longitude, latitude], how the 90-day cooldown filter is built, and how the search radius depends on urgency. Point to the exact lines for each part."
- **How it helped:** The matching engine is the heart of the app and I wanted to be able to explain it properly, not just run it. Code0 walked through the function in order: urgency picks the radius (25, 15 or 10 km), `$geoNear` has to be the first stage of the pipeline and needs the 2dsphere index, and the donor filter combines blood-group compatibility, availability, "not the requester" and the cooldown. It noticed on its own that the 90-day rule is in `eligibility.js` and not in `compatibility.js`, so it opened that file too. It also pointed out two details I had not thought about: a `radiusKm` of 0 is ignored because the code uses `||`, and MongoDB does not complain if latitude and longitude are swapped, it just searches the wrong place.
- **What I verified myself:** I ran the app, logged in as the demo account, posted a request and opened its matched donors. I checked that the distances go from smallest to largest, which matches Code0's point that `$geoNear` returns results nearest first, so no separate sort is needed.
- **Outcome:** Nothing in the code changed, because this task was only for understanding. I can now explain why the order is `[longitude, latitude]`, why the cooldown filter uses `$lte` on a cutoff date, and why the radius grows with urgency. This is the part of the project I am most likely to be asked about.
