# Checkpoint 2026-11-01 (read this first when resuming)

Iron Log is live at https://gym-logger-85d4c.web.app on service worker **`iron-log-v55`**. The standalone Android app (sub-project 28a) is built and tested on the emulator; it waits for the owner's phone test and the GitHub Release upload.

## Git state
- `main` = `origin/main` at 6bc9d9c (looks 2.0, workout screen 2.0, library expansion, new logo, workout card navigation: all deployed earlier).
- Branch **`standalone-prep`** (local only, NOT pushed, NOT merged) holds everything since: spec + plan, update card, build script, Capacitor project, native sign-in bridge, docs, `google-services.json`, sw v55. **The live site was deployed from this branch** (files in `public/`). Next git step: the owner says "merge and push" (`git merge --ff-only standalone-prep` on main, push).
- Merged branches that can be deleted when the owner asks: new-logo, workout-nav, looks-2, workout-screen-2, library-expansion.
- Untracked and harmless: `android/manifest-checksum.txt`.

## What was done since 2026-10-31
1. Body "New entry" fold arrows (all looks). New logo "A" (stacked plates) in PWA icons, in-app logos, Play icon, TWA icons.
2. Workout card: exercise name between previous/next arrows, small tick (Done) button, Carbon uses Bloom's wide demo banner.
3. Demo audit (163 curated + 1,131 catalog; 4 curated were wrong and were fixed).
4. **Standalone app** (spec `docs/superpowers/specs/2026-11-01-standalone-apk-design.md`, plan `docs/superpowers/plans/2026-11-01-standalone-apk.md`, Tasks 1-5 done except the owner steps below):
   - `public/app-update.js` + `public/version.json` + the "New version available" card (website never shows it).
   - `tools/build-app.mjs` + `tools/app-build.mjs`: generate `capacitor/www/` from `public/` (vendored Firebase SDK, local fonts, all 2,572 picture files, no service worker). 131 MB with pictures.
   - `capacitor/` (Capacitor 6, package `app.ironlog`, versionCode 3, release signing from env vars, portrait, new icons, `google-services.json`). Build steps in `capacitor/README.md`.
   - `public/app-bridge.js`: native Google sign-in (`@capacitor-firebase/authentication`, `skipNativeAuth`, then `signInWithCredential`), re-sign-in before Delete my account, sign-out, Back button handler.
   - `public/app.html` (EN/AR) and `CLAUDE.md` Android section updated; the "Download exercise pictures" card is hidden inside the app.
5. Tests: `npm test` 635/635; tests-ui 197/197 (full run after fixing the harness stub `tools/screenshot-harness/stubs/fb.js`, which must export every Firebase import `index.html` uses).

## The APK
- Signed release build, 139.6 MB: `capacitor/android/app/build/outputs/apk/release/app-release.apk`, copy at `Desktop\iron-log-apk\iron-log.apk` (also in the session scratch `Temp\apk\`). Debug builds have another signature: uninstall the release app before installing a debug one.
- Verified on emulator `pixel34`: installs, opens offline with the right fonts and icon, Back exits at the start, tapping Sign in opens Google's own chooser (no developer error). A full sign-in was NOT tested (the emulator was offline).
- Release key SHA-1 `73:4F:6A:4E:78:6D:7B:AA:1F:7C:4B:00:E9:B5:B7:F4:C9:2C:3A:33` is registered in Firebase for `app.ironlog` (the Android OAuth client exists).

## Waiting on the owner (nothing is waiting on Claude)
1. At home: upload `iron-log.apk` as the GitHub Release asset named `iron-log.apk` (not a pre-release). The file was too big to send in chat (30 MiB limit); the owner has OneDrive sync off; the permission check blocked downloading a tunnel tool, so GitHub-from-the-PC is the route.
2. Install on the phone, sign in with Google, check the website workouts appear (same uid), then airplane mode: open a workout with a picture. If sign-in fails, send the exact message.
3. Read Gym visual's terms (https://gymvisual.com/content/3-terms-and-conditions-of-use; returned HTTP 403 to Claude). **No Google Play until read / permission.** The public GitHub release lets anyone download all 1,314 pictures.
4. "merge and push" for `standalone-prep`.

## Releasing a new app version later
Bump `APP_VERSION` (public/app-update.js), `public/version.json`, `versionCode/versionName` in `capacitor/android/app/build.gradle`; rebuild (`node tools/build-app.mjs --demos <dataset at 7455efae41b330c265e7cd4b78dfa848e7ce5ebd>`, `npx cap sync android`, `gradlew.bat assembleRelease` with the IRONLOG_* env vars); owner uploads the APK; deploy `version.json` only on "deploy". Dataset checkout used this time: session scratchpad `dataset` folder (can be re-fetched with `git fetch --depth 1 origin <sha>`).

## Next on the roadmap (decisions in docs/roadmap-v1-features.md)
Meal templates, challenge types + rematch, CSV export, Google Play pack (blocked on the licence), Health Connect (27), data layer (28), V2. Small follow-ups: the in-app logo still reads a bit like an eye (owner approved it); only still frames of the demos were reviewed; `npm audit` flags dev-only vulnerabilities in Capacitor's CLI (not shipped); Android 14+ targetSdk 34 is fine for GitHub, Play will need the current target.

## Gotchas learned
- Machine memory: the Gradle daemon (1.4 GB) and the emulator starve the UI tests (every test then times out at 30 s). Run `gradlew --stop` and close the emulator before `tests-ui`; one run takes about 8 minutes and the harness server can occasionally die mid-run (all later failures say ERR_CONNECTION_REFUSED): rerun.
- Capacitor: `rgcfaIncludeGoogle = true` in `capacitor/android/variables.gradle` is required or the app crashes at launch (missing `GoogleSignIn` class). Capacitor's own Back handling does not exit at the root: `app-bridge.js` does.
- PowerShell `>` corrupts binary output: take emulator screenshots with bash `adb exec-out screencap -p > file`.
