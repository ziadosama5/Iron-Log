# Checkpoint 2026-12-29, end of day (read this first when resuming)

## Where things stand
| | |
|---|---|
| Live site | https://gym-logger-85d4c.web.app on `iron-log-v62`; security rules deployed the same day |
| Android app | version 6, GitHub Release `v6.0` (SHA-256 `2517644a850def8bfbce7ef7c927fb9ea60d4d126073e4520c8d9995af9ef772`) |
| Code | `main`, pushed; code last changed in e6cb804. No unmerged branches from this work |
| Old design | kept at `/classic`, unlinked: the 202 smoke tests drive it |

## Done on 2026-12-29
1. **V2 "Living Barbell"** (v57, v58): new design at every address, full-screen workout, loaded-bar drawings, finished screen with a share picture, new icon and launch animation.
2. **Android version 4** (v59): V2 in the app; the website offers the app on Today and Me.
3. **V2 on every screen, plans between friends, my bar and plates** (v60, Android version 5 = v61): send your days or build a plan for a friend; no 25 kg plates by default; bodyweight workouts end on reps, not "0 kg"; a reload during a workout reopens it. New `plans` collection with its own rules.
4. **Full screen and Check for updates** (v62, Android version 6): draws behind the clock, notch and gesture line; update button on Me. Fixed: app versions 3 to 5 could never read `version.json` (missing CORS header), so their update card had never appeared.

## Last test results
Unit 679, V2 UI 46, smoke UI 202, rules 62: all passed (rules last run before the v60 deploy, unchanged since). Live: 66 files identical, opens online and offline, `version.json` readable from the app's address.

## Not checked by us (needs a real phone or account)
- Version 6: top and bottom edges in light and dark, keyboard over text boxes, Google sign-in. No emulator can run on this computer.
- The update card on a phone with version 5 or older.
- Sending a plan between two real accounts.
- Vibration, frame rate, sharing the finished picture.

## Open, for the owner
- **Exercise pictures:** the owner reports that the author, a friend, agrees as long as the source is credited (it is, in Credits). Before Google Play, get it in writing, and make sure it covers Gym visual, who hold the rights to the pictures.
- Drafts to review when there is time: Arabic exercise names, injury tags, food figures (docs/open-points.md).

## Next ideas (docs/roadmap-v1-features.md)
Meal templates, challenge types and rematch, CSV export, Google Play, Health Connect, data layer. Still in the old arrangement with V2 colours: challenge list, new challenge form, day editor.

## Releasing again
Site only: bump `VERSION` in sw.js, test, deploy after the owner says "deploy" (rules first when they changed). App: also raise `APP_VERSION`, `versionCode/versionName` and `version.json` together, build, the owner uploads `iron-log.apk`, compare the fingerprint, and only then deploy the site.
