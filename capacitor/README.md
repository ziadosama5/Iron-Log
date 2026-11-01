# Standalone Android app (Capacitor)

`www/` is generated from `public/` by `tools/build-app.mjs` (never edit it). Package `app.ironlog`, versionCode 3+, same signing key as the old TWA.

```
. C:\Android\env.ps1; $env:Path=".;"+$env:Path
node tools/build-app.mjs --demos <dataset checkout>   # --no-demos for a quick build
cd capacitor; npx cap sync android
cd android; .\gradlew.bat assembleDebug               # debug APK (different signature: uninstall the release app first)
# release: set IRONLOG_KEYSTORE, IRONLOG_KEYSTORE_PASSWORD, IRONLOG_KEY_PASSWORD (alias ironlog), then
.\gradlew.bat assembleRelease
```
Back button: the WebView's own history is used (the page pushes a step when leaving Today), so Back returns to Today, then exits.
