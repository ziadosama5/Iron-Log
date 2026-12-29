import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_VERSION, apkOffer, newerVersion, shouldCheck } from "../public/app-update.js";

const URL_OK = "https://github.com/ziadosama5/Iron-Log/releases/latest";

test("newerVersion returns the release only when it is a higher whole number with an https link", () => {
  assert.deepEqual(newerVersion(3, { version: 4, url: URL_OK }), { version: 4, url: URL_OK });
});

test("newerVersion is null for equal, older, malformed or unsafe answers", () => {
  for (const bad of [{ version: 3, url: URL_OK }, { version: 2, url: URL_OK }, null, undefined, "x", 4, { version: "9", url: URL_OK }, { version: 4.5, url: URL_OK }, { version: 4, url: "http://x.test/r" }, { version: 4 }, { version: 4, url: 7 }, { version: 4, url: "javascript:alert(1)" }])
    assert.equal(newerVersion(3, bad), null, JSON.stringify(bad));
});

test("shouldCheck is true when never checked or a day has passed", () => {
  assert.equal(shouldCheck(null, 1), true);
  assert.equal(shouldCheck(0, 23 * 3600e3), false);
  assert.equal(shouldCheck(0, 24 * 3600e3), true);
  assert.equal(shouldCheck(5e12, 1e12), true, "a stored time in the future is not trusted");
  assert.equal(shouldCheck(NaN, 1), true);
});

test("the Android app is offered on Android websites only, and the card once", () => {
  const A = "Mozilla/5.0 (Linux; Android 14; SM-A546E) Chrome/130", I = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", D = "Mozilla/5.0 (Windows NT 10.0)";
  assert.deepEqual(apkOffer({ ua: A, native: false, closed: false }), { link: true, card: true });
  assert.deepEqual(apkOffer({ ua: A, native: false, closed: true }), { link: true, card: false });
  assert.deepEqual(apkOffer({ ua: A, native: true, closed: false }), { link: false, card: false });
  assert.deepEqual(apkOffer({ ua: I, native: false, closed: false }), { link: false, card: false });
  assert.deepEqual(apkOffer({ ua: D, native: false, closed: false }), { link: true, card: false });
  assert.deepEqual(apkOffer({ ua: undefined, native: false, closed: false }), { link: true, card: false });
});
test("the Android app may read version.json (another address, so the site must allow it), and it offers a real newer version", async () => {
  const fs = await import("node:fs"), read = f => JSON.parse(fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"));
  const h = Object.fromEntries((read("firebase.json").hosting.headers.find(x => x.source === "/version.json") || { headers: [] }).headers.map(x => [x.key, x.value]));
  assert.equal(h["Access-Control-Allow-Origin"], "*"); assert.equal(h["Cache-Control"], "no-cache");
  const v = read("public/version.json"); assert.equal(v.version, APP_VERSION); assert.deepEqual(newerVersion(APP_VERSION - 1, v), v);
  const g = fs.readFileSync(new URL("../capacitor/android/app/build.gradle", import.meta.url), "utf8"); assert.ok(g.includes("versionCode " + APP_VERSION) && g.includes(`versionName "${APP_VERSION}"`));
});

test("APP_VERSION is a positive whole number", () => {
  assert.ok(Number.isInteger(APP_VERSION) && APP_VERSION >= 3);
});
