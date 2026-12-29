// Version check for the standalone Android app. The website never calls any of this.
// APP_VERSION is bumped by hand for every APK; public/version.json says which version is the newest.
export const APP_VERSION = 6;

const DAY = 24 * 3600e3;

// Website only: who is offered the Android app. link = the row on Me (not in the app itself, not on iPhone or iPad);
// card = the one-time card on Today, only on an Android phone and until it is closed.
export function apkOffer({ ua, native, closed }) {
  const s = String(ua || ""), android = /Android/i.test(s);
  return { link: !native && !/iPhone|iPad|iPod/i.test(s), card: !native && android && !closed };
}

// The newest release when it is a higher whole number with an https link, else null (malformed answers never show a card).
export function newerVersion(current, remote) {
  if (!remote || typeof remote !== "object") return null;
  const { version, url } = remote;
  if (!Number.isInteger(version) || version <= current) return null;
  if (typeof url !== "string" || !url.startsWith("https://")) return null;
  return { version, url };
}

// Ask at most once a day; a stored time that is in the future or not a number does not block the check.
export function shouldCheck(lastMs, nowMs) {
  if (typeof lastMs !== "number" || !Number.isFinite(lastMs) || lastMs > nowMs) return true;
  return nowMs - lastMs >= DAY;
}
