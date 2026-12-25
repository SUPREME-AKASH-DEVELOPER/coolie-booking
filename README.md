# Coolie Booking

A porter at your door when the train stops. Say which coach you're in and how many bags you have. Porters at the station see it, say yes, and you see their names and badge numbers before you arrive.

**Open it:** https://coolie-booking-service.onrender.com

![Paper cutout porters carrying suitcases beside a train](frontend/public/og.jpg)

## How it works

**Passengers** fill in a ticket. The platform changes as they type: the coach letter appears on the train, and porters line up with the bags on their heads. After booking, the porters are blank paper until a real one says yes.

**Porters** sign on with a station, a name and a badge number. They see who's arriving next and can take a job, drop out or mark the bags as delivered.

Both sides update by themselves.

**Below the form,** scrolling walks a passenger and a porter from the window seat to the auto outside, and a small demo shows one booking from both sides. The demo runs the same rules as the real desk.

## What's private

- The porters' board shows the train, coach and number of bags. It never shows the passenger's name.
- A porter sees the name only after taking the job.
- Only the browser that made a booking can open or cancel it.
- Bookings are removed half an hour after the train arrives.

## Run it

You need Node 20 or newer.

```bash
cd backend
npm install
npm start        # pages and server on http://localhost:5000
npm test
```

Bookings are kept in memory. To keep them through a restart, copy `backend/.env.example` to `backend/.env` and add a MongoDB address. Never commit that file.

If the server can't be reached, the page says so and becomes a practice desk that keeps bookings in your browser. Open the porters' page in a second tab to try both sides.

## What's where

| File | What it does |
| --- | --- |
| `backend/desk.js` | Every booking rule. The page has a copy, and a test checks they match |
| `backend/app.js` | The server and its live updates |
| `backend/store.js` | Saves to MongoDB when there is one |
| `frontend/public/station.js` | Draws the train, the porters and the bags |
| `frontend/public/office.js` | Talks to the server, or runs the practice desk |
| `frontend/public/more.js` | The station clock, the walk to the road and the two-sided demo |
| `frontend/public/walk/` | The paper pieces the walk is built from |

## Putting it online

- **Pages (Vercel):** import the repository. `vercel.json` has the settings, and every push to `main` goes live.
- **Server (Render):** folder `backend`, build command `npm install`, start command `npm start`. `MONGO_URI` goes in the environment settings.

The server's address is in the `booking-server` tag at the top of each page.

## Limits

This is a learning project. Anyone can sign on as a porter, so a real station would have to check the badge numbers. It doesn't handle prices or payment.

---

Made by [Akash Lakhwan](https://akash-portfolio-ashy.vercel.app/)
