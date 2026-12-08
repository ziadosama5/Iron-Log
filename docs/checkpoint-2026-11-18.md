# Checkpoint 2026-11-18 (read this first when resuming)

Iron Log is live at https://gym-logger-85d4c.web.app on service worker **`iron-log-v56`**: the workout fixes (sub-project 29) were deployed on 2026-12-08 from branch `workout-fixes` (local, not merged or pushed yet). Everything from the 2026-11-01 checkpoint is still open.

## Git state
- `main` = `origin/main` at 6bc9d9c.
- Branch **`standalone-prep`** (local only, not pushed, not merged): standalone Android app work, sw v55 (the live site was deployed from it).
- Branch **`workout-fixes`** is on top of `standalone-prep` (local only). Nothing is merged, pushed or deployed. Next git step when the owner approves: deploy hosting from `workout-fixes`, then `git merge --ff-only` both branches into main and push.
- Untracked and harmless: `android/manifest-checksum.txt`.

## What was built (the owner's five comments of 2026-11-18)
Decisions are in docs/superpowers/plans/2026-11-18-workout-fixes.md; each can be overruled.
1. **Set-row logger.** Logged rows, then one open row with weight and reps steppers side by side, the set-type control and "✓ Log set N", then quiet preview rows that follow the steppers. A logged row opens in place with Save / Cancel / Delete set. Last time and advice sit above the list; Target, Bodyweight and Remove exercise are in an "Options" fold. The e1RM column is gone.
2. **One exercise picker** for the workout, "+ Add exercise" and "Swap" in the Days editor: muscle tabs, curated-first short lists, day-first ranked search, "N more in other muscles", own-exercise row.
3. **Advisor** judges the working weight (a single heavier set no longer makes 15 reps read as "under 8").
4. **Bodyweight switch** only where `bwApplies` (bodyweight, typed, or already on).
5. **Drag to reorder** in Edit day (handle, keyboard arrows, `moveItem`); ↑/↓ buttons removed.
A review pass added: previews follow the steppers, a hidden exact name still gets a row (or "Already in this workout"), empty-focus day = free workout tabs, drag safeguards, tab focus after a tap, dead code and unused Arabic keys removed.

## Tests
`npm test` 640/640. tests-ui: 200/200 before the review fixes; the set-list, search and picker tests were rerun after them (28 pass, 3 of them new or extended). Run the full `tests-ui` suite once more before deploying (close the Gradle daemon and the emulator first).

## Owner: check on the phone after the deploy
- Log a set: steppers and "✓ Log set N" in one row; tap + on weight and the grey preview rows change; tap a logged row, change it, Save / Delete set.
- Options fold: Target, Remove exercise; Bodyweight only on push-ups, pull-ups, a typed exercise (not on bench press).
- Days: drag the ≡ handle to reorder; "+ Add exercise" and "Swap" open the picker; type a full exercise name your gym hides.
- Advice after 15 reps at a lighter weight does not say "under 8".
- Arabic and both looks (Carbon, Bloom) on the workout card.

## Still waiting on the owner (from 2026-11-01)
1. Upload `iron-log.apk` as the GitHub Release asset named `iron-log.apk`.
2. Install on the phone, sign in with Google, check the workouts appear, then airplane mode.
3. Read Gym visual's terms; no Google Play until then.
4. "merge and push" for `standalone-prep` (and now `workout-fixes`).
See docs/checkpoint-2026-11-01.md for the details and the release steps.
