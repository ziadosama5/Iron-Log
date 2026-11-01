# Standalone Android app Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Capacitor Android app (`app.ironlog`) that carries the web code, the Firebase SDK, the fonts and all 1,314 exercise GIFs inside it, signs in with native Google sign-in, and tells the person when a newer version exists.

**Architecture:** `tools/build-app.mjs` generates `capacitor/www/` from `public/` (rewrites the CDN URLs to local files, switches `DEMO_BASE`, copies the pictures, drops the service worker). A Capacitor project in `capacitor/` wraps `www/`. Two small browser modules, `public/app-update.js` (version check) and `public/app-bridge.js` (native sign-in), do nothing on the website.

**Tech Stack:** Capacitor 6, `@capacitor-firebase/authentication` (Google sign-in, `skipNativeAuth`), Gradle/JDK 17 from `C:\Android`, Node built-in test runner, Playwright (tests-ui).

**Spec:** `docs/superpowers/specs/2026-11-01-standalone-apk-design.md`

## Global Constraints
- Branch `standalone-prep` only. Never run `firebase deploy` without the owner's word "deploy" (the website, `version.json` and `app.html` ship only then). Nothing is published as a GitHub Release by the agent.
- Package `app.ironlog`; signing key `C:/Android/keys/ironlog.keystore` (alias `ironlog`; passwords from `C:/Android/keys` via `BUBBLEWRAP_*`-style environment variables, never written into a file in the repo); `versionCode` starts at 3 (the TWA used 1 and 2).
- The website behaviour is unchanged: every new browser module is a no-op unless `window.Capacitor?.isNativePlatform()` is true.
- English text is the key, every new visible string needs an Arabic entry in `public/lang-ar.js`; any new `public/*.js` goes into `APP_SHELL` in `public/sw.js` and `VERSION` is bumped at the next deploy.
- Pictures: `DEMO_BASE` stays the jsDelivr URL on the website; only the app build changes it. Do not publish to Google Play.
- Files in `public/` use CRLF in some cases: edit with exact-text tools or a script that preserves the line endings.

## Review Focus
- First launch with no network: the app must open to the sign-in screen (Firebase SDK and fonts are local, not on gstatic/Google Fonts).
- A signed-in person with no network opens Today and a workout with pictures (local files, no service worker).
- The same Google account gives the same uid as the website (no duplicate data).
- Update check: offline, a malformed `version.json`, an older or equal version, and a dismissed card never show or break anything.
- The build never copies anything outside `public/` and never ships `sw.js` registration, `.well-known` or test files into `www/`.

---

### Task 1: Version check and "New version available" card

**Files:**
- Create: `public/app-update.js`, `public/version.json`, `tests/app-update.test.js`
- Modify: `public/index.html` (card on Today, check on start), `public/sw.js` (APP_SHELL), `public/lang-ar.js`, `tests-ui/smoke.test.mjs`

**Interfaces:**
- Produces: `export const APP_VERSION` (integer, bumped by hand per APK), `export function newerVersion(current: number, remote: unknown): {version:number,url:string}|null` (null for anything malformed, equal or older, url must start with `https://`), `export function shouldCheck(lastCheckMs: number|null, nowMs: number): boolean` (true when never checked or ≥ 24 h ago).

- [ ] **Step 1: Write failing tests** in `tests/app-update.test.js`: `newerVersion(3,{version:4,url:"https://x/r"})` returns the object; `{version:3}`, `{version:2}`, `null`, `{version:"9"}`, `{version:4,url:"http://x"}` and a missing url all return null; `shouldCheck(null,1)` true, `shouldCheck(0, 23*3600e3)` false, `shouldCheck(0, 24*3600e3)` true.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `public/app-update.js` per the interfaces; `public/version.json` = `{"version":3,"url":"https://github.com/ziadosama5/Iron-Log/releases/latest"}`.
- [ ] **Step 4: Wire** in `index.html`: when native, after sign-in and at most once a day (`localStorage ironlog.updateCheck`), `fetch("https://gym-logger-85d4c.web.app/version.json",{cache:"no-store"})` inside try/catch; a dismissible card on Today ("New version available", button "Open" via `window.open(url,"_blank")`, "Not now" remembers the dismissed version in `localStorage ironlog.updateSeen`). Arabic entries for the three strings. Add `/app-update.js` and `/version.json` to `APP_SHELL`.
- [ ] **Step 5: UI test** (`tests-ui`): with `window.Capacitor={isNativePlatform:()=>true}` injected and `version.json` routed to version 99, the card shows and "Not now" hides it; routed to version 3, or on web (no Capacitor), it does not show.
- [ ] **Step 6: Run** `npm test` and the new UI test — Expected: PASS. Commit "feat: new-version card for the standalone app".

### Task 2: Build script that generates `capacitor/www/`

**Files:**
- Create: `tools/app-build.mjs` (pure helpers, unit-tested), `tools/build-app.mjs` (CLI), `tests/app-build.test.js`
- Modify: `.gitignore` (`capacitor/www/`, `capacitor/node_modules/`, `capacitor/android/app/build/`)

**Interfaces:**
- Produces: `rewriteFirebaseImports(js: string, localBase: string): string` (every `https://www.gstatic.com/firebasejs/10.12.2/<file>` becomes `<localBase><file>`), `rewriteDemoBase(js: string): string` (the `DEMO_BASE` constant in `exercise-gifs.js` becomes `"./demos/"`), `stripServiceWorker(html: string): string` (removes the `navigator.serviceWorker.register` call and the Google Fonts `<link>`s, adds `<script>window.__APP__=true</script>` in `<head>`), `demoFiles(gifs: object): string[]` (the `videos/<id>.gif` and `images/<id>.jpg` paths for every non-null id).
- CLI: `node tools/build-app.mjs --demos <path to the dataset repo checkout>` writes `capacitor/www/`; `--no-demos` writes a build without pictures (used by tests and `DEMO_BASE = ""`).

- [ ] **Step 1: Write failing tests** for the four helpers with small inputs (an import line, a `DEMO_BASE` line, an html page with the SW registration and a fonts link, a two-entry GIF map including a null).
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** the helpers and the CLI: copy `public/` to `capacitor/www/` excluding `sw.js`, `.well-known`, `*.apk`, `privacy.html`-style pages stay; vendor the Firebase 10.12.2 ESM files the app imports (listed by scanning for `gstatic.com/firebasejs` in `public/*.html`/`*.js`, downloaded once into `tools/vendor-cache/` and copied to `www/vendor/firebase/`, including their relative imports); vendor the three font families as local `@font-face` (woff2 in `www/fonts/`); copy `demoFiles` from the dataset checkout into `www/demos/`; print the total size.
- [ ] **Step 4: Run** `npm test` — Expected: PASS. Run `node tools/build-app.mjs --no-demos` and check `capacitor/www/index.html` has no `gstatic.com` or `fonts.googleapis.com` text. Commit "feat: build script for the standalone app".

### Task 3: Capacitor project, signing, debug install

**Files:**
- Create: `capacitor/package.json`, `capacitor/capacitor.config.json` (`appId app.ironlog`, `appName Iron Log`, `webDir www`, `android.allowMixedContent false`), `capacitor/android/` (generated by `npx cap add android`), `capacitor/README.md` (build steps)
- Modify: `capacitor/android/app/build.gradle` (`versionCode 3`, `versionName "3"`, release `signingConfig` reading the keystore path and passwords from environment variables), `AndroidManifest.xml` (portrait lock, theme colours as in the TWA manifest)

- [ ] **Step 1:** From `capacitor/`: `npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/app @capacitor-firebase/authentication`, then `npx cap add android`; app icon and splash from `brand/iron-log-icon-square.svg` (rendered PNGs via `@capacitor/assets` or by copying the Bubblewrap-generated mipmaps from `android/app/src/main/res`).
- [ ] **Step 2:** `node tools/build-app.mjs --no-demos && npx cap sync android` then `gradlew.bat assembleDebug` (JDK 17 from `C:\Android`, add `.` to PATH as in `docs`); Expected: `app-debug.apk` builds.
- [ ] **Step 3:** Install on the emulator `pixel34` (`adb install -r`), open it with the network off — Expected: the sign-in screen appears with the right fonts. Screenshot with `adb exec-out screencap`.
- [ ] **Step 4: Back button** (`@capacitor/app` `backButton`: exit at the root, otherwise `history.back()`). Verify on the emulator. Commit "feat: Capacitor project for the standalone app".

### Task 4: Native Google sign-in bridge

**Files:**
- Create: `public/app-bridge.js`, `tests/app-bridge.test.js`
- Modify: `public/index.html` (sign-in click handler), `public/sw.js` (APP_SHELL), `capacitor/android/app/src/main/res/values/strings.xml` (`default_web_client_id` = the existing web OAuth client id from `firebase-config`), `capacitor/android/app/google-services.json` (downloaded by the owner from the Firebase console: Android app `app.ironlog` with the key's SHA-1)

**Interfaces:**
- Produces: `export const isNative = () => boolean` (`window.Capacitor?.isNativePlatform?.() === true`), `export function credentialFrom(result: unknown): {idToken:string, accessToken:string|null}|null` (null when `result.credential.idToken` is not a non-empty string), `export async function nativeGoogleCredential(): Promise<{idToken,accessToken}|null>` (calls `FirebaseAuthentication.signInWithGoogle({skipNativeAuth:true})`, null on cancel or error).

- [ ] **Step 1: Write failing tests** for `isNative` (with and without a stub `window`) and `credentialFrom` (valid, empty token, missing credential, non-object).
- [ ] **Step 2: Run** `npm test` — Expected: FAIL. **Step 3: Implement** the module. 
- [ ] **Step 4: Wire** the sign-in handler in `index.html`: when `isNative()`, `const c = await nativeGoogleCredential(); if (c) await signInWithCredential(auth, GoogleAuthProvider.credential(c.idToken, c.accessToken))`; else the existing popup/redirect path. Cancelled sign-in shows the existing "Sign-in cancelled" message. Import `signInWithCredential` with the other auth imports.
- [ ] **Step 5: Owner action** (stop and ask): create the Android client for `app.ironlog` + the signing key SHA-1 in Google Cloud Console, add the Android app in the Firebase console and give `google-services.json`. Then on a real phone: sign in, open the same account's data — Expected: the workouts from the website appear (same uid). Run `npm test`. Commit "feat: native Google sign-in for the standalone app".

### Task 5: Pictures inside, offline first launch, release build

**Files:**
- Modify: `tools/build-app.mjs` (size report), `capacitor/README.md`, `public/app.html` (EN + AR: size about 130 MB, how to update), `tests/pages.test.js` if it pins `app.html` text

- [ ] **Step 1:** Clone the dataset at the pinned commit (`7455efae41b330c265e7cd4b78dfa848e7ce5ebd`) outside the repo and run `node tools/build-app.mjs --demos <checkout>`; Expected: `www/demos/` holds every file from `demoFiles(GIFS)`, size printed (about 130 MB).
- [ ] **Step 2:** `npx cap sync android`, `gradlew.bat assembleRelease` signed with the real key; Expected: `app-release.apk` (also `bundleRelease` for later Play). Copy it to a scratch folder as `iron-log.apk`.
- [ ] **Step 3: Device checks** (emulator for 1–3, owner's phone for 4–5): installs over the TWA with `adb install -r`; offline first launch shows sign-in; after sign-in (phone) a workout with a GIF opens with the network off; the update card appears when `version.json` is served as version 99 (local server); rotation stays portrait; Back exits from Today.
- [ ] **Step 4:** Update `app.html` text and the docs (`CLAUDE.md` Android section: Capacitor replaces the TWA, build steps, updates by notice). `npm test` and `cd tests-ui && npm test` — Expected: PASS. Commit "feat: standalone app release build and docs".
- [ ] **Step 5: Stop** and give the owner the APK path to upload as the GitHub Release asset `iron-log.apk`, with the deploy of `version.json` + `app.html` waiting for the word "deploy".
