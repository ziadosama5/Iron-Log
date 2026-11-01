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
