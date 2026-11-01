# Standalone Android app (sub-project 28a): design

Date 2026-11-01. Owner decisions: all 1,314 exercise GIFs inside the app; updates by a "new version" notice plus a new APK (no live updates). Replaces the thin TWA of 2026-10-20 (`android/`, package `app.ironlog`). Builds on `2026-10-31-standalone-health-data-roadmap.md` (step 26).

## Goal
One installable app that opens and works fully offline from the first launch, with every demo picture inside it, signed in with Google, using the same Firebase project and the same data as the website. The website and the installed PWA are not changed in behaviour.

## Standing rules (owner)
- The live site is not disturbed: all work on a branch, nothing deployed without the word "deploy"; the web app stays one codebase (`public/`).
- Stay on the Firebase free plan; no data change; current users keep their data.
- Distribution first as a GitHub Release asset `iron-log.apk`; Google Play later.

## Decisions
1. **Shell:** Capacitor 6 (Android only), `webDir` = a copy of `public/` made by a build script (`tools/build-app.mjs`), never edited by hand. Package `app.ironlog`, same signing key (`C:/Android/keys/ironlog.keystore`), `versionCode` 3 and up (the TWA is 1 and 2), so the new APK installs over the old one.
2. **Pictures:** all 1,314 GIFs and still JPGs are copied into `www/demos/` at build time (about 130 MB); `DEMO_BASE` is set to the bundled folder by the build only (`DEMO_BASE` stays the jsDelivr URL on the website). The service-worker demo caches are not used inside the app (the files are local). The app size is reported in the release notes.
3. **Updates:** the website publishes `version.json` (`{"version":N,"url":"<release page>"}`) with each release; the app checks it when it opens (online, at most once a day) and shows a dismissible "New version available" card on Today with an Open button. Nothing downloads or installs by itself. A hosting deploy changes the website and the PWA only; a change to the app needs a new APK.
4. **Sign-in:** the WebView cannot run the Google popup/redirect flow. Use the native Google sign-in plugin (Credential Manager) to get a Google ID token, then `signInWithCredential(auth, GoogleAuthProvider.credential(idToken))` on the web SDK. The web path (`signInWithPopup`) stays for browsers. The same Google account gives the same uid, so data is shared with the website. The OAuth Android client (package + SHA-1 of the signing key) is created by the owner in Google Cloud Console; the web client id is reused for the token audience.
5. **Offline:** Firestore keeps `persistentLocalCache` (IndexedDB in the WebView). The app shell is local, so the service worker is not registered inside the app (no cache-version drift between the bundled code and a stale worker).
6. **Back button, rotation, status bar:** the existing `history` handling (Back to Today, then exit) is kept; portrait lock and theme colours as in the TWA manifest; Capacitor App plugin `backButton` exits at the root.
7. **Distribution size:** a GitHub Release asset is limited to 2 GB, so 130+ MB is fine. Google Play AAB base size is 200 MB, so the pictures go into an install-time asset pack when the Play build is made (outside this sub-project; noted so the folder layout allows it).

## Not in this sub-project
Health Connect (27), the data layer (28), Google Play listing, push notifications, iOS.

## Risks
- **Picture licence (open):** the GIFs are (c) Gym visual and the dataset repo grants no rights beyond Gym visual's terms (the terms page could not be read from here: HTTP 403). Bundling all 1,314 inside an app that is handed to other people raises the exposure from "hotlinked" to "redistributed". Rule for this sub-project: ship the APK only as a GitHub Release for the owner and invited people; do not publish to Google Play until the owner has read the terms or has written permission. `DEMO_BASE = ""` (kill switch) still removes every picture in a build.
- **Sign-in is the riskiest part:** it needs the owner's Google Cloud step and a real phone to test; the emulator needs a Google account.
- **Two codebases drifting:** avoided because `www/` is generated from `public/` at build time and the app has no code of its own except the sign-in bridge and the update check, both behind `window.Capacitor` checks.
- **APK size and install time** (130 MB): shown on the download page (`app.html`).

## Testing
- Unit: `version.json` comparison (`newerVersion(current, latest)`), the sign-in bridge's argument handling (pure parts), `DEMO_BASE` rewrite in the build script, a test that the build copies every file named in `GIFS` and nothing outside `public/`.
- UI (`tests-ui`): the "New version available" card appears for a newer `version.json` and not for the same one, on web it never appears; Classic/Carbon/Bloom screens unchanged (existing suite).
- Device: `bubblewrap` is replaced by `npx cap sync android` + Gradle `assembleRelease`; install over the old APK with `adb install -r` on the emulator; checks: icon and splash, offline first launch with a picture shown, Google sign-in on a real phone, Back button, rotation lock, update card.

## Plan outline (task list for the plan)
1. Build script and `www/` generation (+ tests). 2. Capacitor project on a branch, signing config, versionCode. 3. Bundled demos (`DEMO_BASE` switch, copy, size report). 4. Native Google sign-in bridge. 5. `version.json` and the update card (+ `app.html` text, Arabic strings). 6. Emulator and phone checks, release notes, GitHub Release by the owner.
