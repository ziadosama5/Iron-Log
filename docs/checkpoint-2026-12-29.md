# Checkpoint 2026-12-29 (read this first when resuming)

- V2 is the design at every address (sw v58); the design before it stays at `/classic`. New icon (barbell bent into a tick) and launch animation. Merged to `main`; check `git status -sb` for whether it is pushed.
- Live site: `iron-log-v58`, deployed 2026-12-29 (V2 for everyone).
- Summary in CLAUDE.md; spec and plan: docs/superpowers/*/2026-12-29-v2-living-barbell*.md.

## Next
1. Phone feedback. Known small one: reloading with a sheet open over the workout returns to Today with Resume and one spare Back step.
2. Android app version 4 (V2, new icon) is built and signed: Desktop\iron-log.apk. Order: owner tests it on the phone, uploads it as a GitHub Release asset named iron-log.apk, THEN deploy sw v59 (Android offer on Today and Me, version.json 4, faster first Log set). Not run on an Android device or emulator: the emulator needs a hypervisor driver.
3. The three owner steps of 2026-11-01 (APK release, phone sign-in test, picture licence) are still open.

## Not checked
A real phone: vibration, frame rate, the share sheet with a file, safe areas. The Android build with V2.
