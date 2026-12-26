# HBVB Stats: edit, publish and update

Dec 25, 2026 · @David

## Quick reference

Edit the code, try it on the PC, save it to GitHub, build, deploy. Tablets pick up the change when next opened online.

```powershell
cd C:\9-personal\brynja\SR-stats
npm test          # check the scoring rules
npm run dev       # try changes at http://localhost:5181 (Ctrl+C to stop)
git add .
git commit -m "Describe the change"
git push          # save to GitHub
npm run build     # compile into dist\
npx wrangler deploy --assets=./dist --name hbvb-stats --compatibility-date=2026-12-01
```

Live app: [hbvb-stats.david-rodgers-vb.workers.dev](https://hbvb-stats.david-rodgers-vb.workers.dev)

## Making edits

Start from a clean, current copy, so any edit can be undone:

```powershell
cd C:\9-personal\brynja\SR-stats
git status     # should say "working tree clean"
git pull       # get any changes made elsewhere
```

If `git status` lists changes you want to keep, commit them first (see Save to GitHub).

Then either:

- **Ask Claude Code.** In the same folder, run `claude` and describe the change. For bigger changes, add them to `SR-stats-rqmts.txt` and point Claude to it.
- **Edit the files yourself:**

| To change | File |
| --- | --- |
| Colors, sizes, layout | `src/style.css` |
| Averages, the 20 rating columns (`COLUMNS`), CSV contents | `src/stats.ts` |
| Home screen and Export CSV | `src/Home.tsx` |
| Roster | `src/Roster.tsx` |
| Session screen and ratings table | `src/Collect.tsx`, `src/StatsTable.tsx` |
| Rating popup | `src/RatingPopup.tsx` |
| Drill picker | `src/DrillPicker.tsx` |
| Past sessions | `src/History.tsx` |
| App name | `index.html`, `vite.config.ts`, `src/Home.tsx` |
| Icons and logo | `public/` |
| Saved data | `src/db.ts` |

> ⚠️ In `src/db.ts`, keep the database name `sr-stats` and leave versions 1 and 2 as they are. Changing what is stored needs a new `db.version(3)`; otherwise tablets can lose access to their stats.

## Rebuild and test on the PC

Run these in `C:\9-personal\brynja\SR-stats`, in order:

1. `npm test` checks averages, ordering and CSV. Every test should pass.
2. `npm run dev` opens a practice copy at http://localhost:5181 that updates as you save. It has its own data, separate from the tablets. Press Ctrl+C to stop it.
3. `npm run build` type-checks and compiles the app into `dist\`. It must finish without errors.
4. `npm run preview` (optional) serves exactly what you will publish, at http://localhost:5180.

On a new PC, or if `node_modules` is missing, run `npm install` first. A “port already in use” error means an earlier copy is still running.

## Save to GitHub

Once a change works, commit and push it before publishing, so the code behind the live app is saved:

```powershell
git status                            # see what changed
git add .
git commit -m "Describe the change"
git push
```

- **Repository:** [davidvb11758/sr-stats](https://github.com/davidvb11758/sr-stats), branch `main`.
- **Pushing saves code only.** It doesn’t publish the app or back up stats.
- **Left out by `.gitignore`:** `node_modules`, `dist`, `.wrangler`, zips and CSVs. Exported CSVs hold player names, so don’t force them in.
- **On a new PC:** `git clone https://github.com/davidvb11758/sr-stats.git`, then `cd sr-stats` and `npm install`.

## Publish to Cloudflare

Publishing uploads whatever is in `dist\`, so build first:

```powershell
cd C:\9-personal\brynja\SR-stats
npm run build
npx wrangler deploy --assets=./dist --name hbvb-stats --compatibility-date=2026-12-01
```

- **Keep the window open** until you see the web address and a `Current Version ID`. Closing it early stops the upload.
- **Check it:** open the [live app](https://hbvb-stats.david-rodgers-vb.workers.dev). The `Version` line at the bottom of the home screen shows when that copy was built.
- **Sign in** only if asked: `npx wrangler login`, using the same Cloudflare account.
- **Keep the name `hbvb-stats`.** Another name is another web address, where the app starts empty.
- **History:** `npx wrangler deployments list --name hbvb-stats`
- **Undo a bad release:** `npx wrangler rollback --name hbvb-stats` returns to the version before it.

## Update a tablet or iPad

There’s nothing to reinstall: the app updates itself when opened with internet. Do this before practice, not during it, since the app reloads when it finds a new version.

1. Connect the tablet to Wi-Fi.
2. Close HBVB Stats completely. On iPad, swipe up from the bottom, pause, then swipe the app away. On Android, open recent apps and swipe it away.
3. Open it from the home screen icon and wait about 30 seconds. It may reload by itself.
4. Check the `Version` line at the bottom of the home screen. It should show when you built the update. If not, repeat steps 2 and 3.

Stats and any session in progress stay on the tablet. Don’t delete the icon or clear the browser’s data, which can erase them.

The app works on an iPad in Safari. The update steps were tested on a PC, so check the Version line the first time.

### First install on a new tablet

1. Open [hbvb-stats.david-rodgers-vb.workers.dev](https://hbvb-stats.david-rodgers-vb.workers.dev) in Safari (iPad) or Chrome (Android).
2. On iPad, tap **Share**, then **Add to Home Screen**, leaving **Open as Web App** on. On Android, tap **⋮**, then **Add to Home screen** or **Install app**.
3. Open it from the new icon and enter the roster there. It starts empty.

Always open it from the icon afterwards, because a browser tab can keep a separate set of stats.

## If something goes wrong

- **A tablet shows the old version.** Open the live app on the PC. If the PC is new, close and reopen the tablet app on Wi-Fi. If the PC is old too, run the build and publish steps again.
- **Uncommitted edits went wrong.** `git restore --staged --worktree .` returns the files to the last commit. The discarded edits can’t be recovered. New files you never added stay.
- **A published change broke something.** Run the rollback command above to fix the live app. If your last commit caused it, `git revert --no-edit HEAD` and then `git push` undo it in the code too.
- **A lost or wiped tablet.** Its stats go with it. **Export CSV** saves a copy you can read, but the app can’t load it back. Export after practices, and try it once so you know where the file goes.
