# HBVB Stats

Tracks volleyball serve-receive ratings (3, 2, 1, 0) by player, per session and
cumulative, for Hamilton High School. Requirements: `SR-stats-rqmts.txt`. Same
stack as ClickScout (React, TypeScript, Vite, Dexie, installable PWA).

Colors and logo come from `images/`; the colors are listed at the top of
`src/style.css`. `public/icon.svg` is a copy of `images/HHS.svg`, and the PNG
icons beside it were rendered from it, so replace those too if the logo changes.

## Run it

```
npm install     # first time only
npm start       # builds, then serves at http://localhost:5180
```

`npm run dev` (port 5181) is for changing code. `npm test` runs the tests.

**Keep real stats at port 5180.** The browser stores data per address and per
browser, so another port, another browser or another device starts empty.

## Using it

1. **Roster:** add each player's name.
2. **Practice** or **Game:** starts a session stamped with the device's date and time.
3. **New Drill** (opens by itself in a new session): tap names to add them, drag ≡
   to order them, then **Begin**.
4. Tap a name, then tap 3, 2, 1 or 0. **Undo** removes the last rating; press it
   again to step further back.
5. **Edit Drill** changes who is in it. **End Drill** shows the whole roster A–Z,
   read-only.
6. **End session** when finished. Closing the app does not end it.

**Past sessions** on the home screen shows any finished session.

## Rules

- Average = total points ÷ total attempts, to 2 decimals. Cumulative covers every
  session, games and practices alike.
- Ratings belong to the session, so a player's columns carry over from one drill
  to the next. The table shows the latest 20; all are counted.
- A new drill starts with the previous drill's players and order.
- Ratings can only be entered or undone while a drill is running.
- A past session shows every rating, and cumulative as it stood at that session.
- Removing a player keeps their ratings. Adding the same name brings them back.

## Backup

**Export CSV** on the home screen writes one row per attempt, which opens in Excel.
The app cannot load a CSV back in.

## iPad and Android

With the PC and tablet on the same Wi-Fi, `npm start` prints a "Network" address
that the tablet's browser can open. This is good for trying it out, not for a
season's stats: it needs the PC running, cannot be installed for offline use, and
data is lost from view if the PC's address changes.

For real use, the app is published on Cloudflare at
https://hbvb-stats.david-rodgers-vb.workers.dev. Open that on the tablet and add
it to the home screen. Only the app is hosted; ratings stay on the tablet.

To publish a change:

```
npm run build
npx wrangler deploy --assets=./dist --name hbvb-stats --compatibility-date=2026-12-01
```

Wait for the address and "Current Version ID" before closing the window. Keep the
same name: a different one is a different address, where the app starts empty.

## Older version

`v1-source.zip` holds the source from before the drill rewrite.
