// The few things that only exist inside the standalone Android app (Capacitor). Everything is a no-op on the website.
export const isNative = (win = globalThis) => win?.Capacitor?.isNativePlatform?.() === true;

// Back button: step back through the page's own history, leave the app at the root.
export const backAction = e => (e && e.canGoBack === true ? "back" : "exit");

export function installBackButton(win = globalThis) {
  if (!isNative(win)) return false;
  const App = win.Capacitor.Plugins?.App;
  if (!App?.addListener) return false;
  App.addListener("backButton", e => { if (backAction(e) === "back") win.history.back(); else App.exitApp(); });
  return true;
}

// The clock and battery: white on a dark page, black on a light one. Older app versions have no IronBars: nothing happens.
export function syncNativeBars(dark, win = globalThis) {
  if (!isNative(win) || typeof win.IronBars?.setDark !== "function") return false;
  try { win.IronBars.setDark(!!dark); return true; } catch { return false; }
}

// Google sign-in: the WebView cannot run the popup, so the plugin shows the native account chooser and returns the
// Google tokens; the page hands them to the web SDK (skipNativeAuth), so the person gets the same uid as on the website.
export function credentialFrom(result) {
  const c = result && typeof result === "object" ? result.credential : null;
  if (!c || typeof c.idToken !== "string" || !c.idToken) return null;
  return { idToken: c.idToken, accessToken: typeof c.accessToken === "string" && c.accessToken ? c.accessToken : null };
}

export async function nativeGoogleCredential(win = globalThis) {
  if (!isNative(win)) return null;
  try { return credentialFrom(await win.Capacitor.Plugins.FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })); }
  catch { return null; }
}

// Forget the chosen Google account on the phone so the next sign-in shows the chooser again. Best effort.
export async function nativeSignOut(win = globalThis) {
  if (!isNative(win)) return;
  try { await win.Capacitor.Plugins.FirebaseAuthentication.signOut(); } catch { /* nothing to forget */ }
}
