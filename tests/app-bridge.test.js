import { test } from "node:test";
import assert from "node:assert/strict";
import { isNative, backAction, installBackButton } from "../public/app-bridge.js";

test("isNative is true only inside the Capacitor app", () => {
  assert.equal(isNative(undefined), false);
  assert.equal(isNative({}), false);
  assert.equal(isNative({ Capacitor: { isNativePlatform: () => false } }), false);
  assert.equal(isNative({ Capacitor: { isNativePlatform: () => true } }), true);
});

test("backAction goes back while the page has history and exits at the root", () => {
  assert.equal(backAction({ canGoBack: true }), "back");
  assert.equal(backAction({ canGoBack: false }), "exit");
  assert.equal(backAction(undefined), "exit");
  assert.equal(backAction({}), "exit");
});

test("syncNativeBars tells the app light or dark, and is harmless on the website and in older app versions", async () => {
  const { syncNativeBars } = await import("../public/app-bridge.js"), Capacitor = { isNativePlatform: () => true }, got = [];
  assert.equal(syncNativeBars(true, {}), false); assert.equal(syncNativeBars(true, { Capacitor }), false);
  assert.equal(syncNativeBars(true, { Capacitor, IronBars: { setDark: v => got.push(v) } }), true); syncNativeBars(undefined, { Capacitor, IronBars: { setDark: v => got.push(v) } });
  assert.deepEqual(got, [true, false]); assert.equal(syncNativeBars(true, { Capacitor, IronBars: { setDark() { throw 1; } } }), false);
});

test("installBackButton does nothing on the website", () => {
  assert.equal(installBackButton({}), false);
});

test("installBackButton wires the App plugin: back goes back, root exits", () => {
  let handler, back = 0, exit = 0;
  const win = { Capacitor: { isNativePlatform: () => true, Plugins: { App: { addListener: (n, f) => { assert.equal(n, "backButton"); handler = f; }, exitApp: () => exit++ } } }, history: { back: () => back++ } };
  assert.equal(installBackButton(win), true);
  handler({ canGoBack: true }); assert.deepEqual([back, exit], [1, 0]);
  handler({ canGoBack: false }); assert.deepEqual([back, exit], [1, 1]);
});

import { credentialFrom, nativeGoogleCredential, nativeSignOut } from "../public/app-bridge.js";

test("credentialFrom needs a non-empty Google id token", () => {
  assert.deepEqual(credentialFrom({ credential: { idToken: "abc", accessToken: "def" } }), { idToken: "abc", accessToken: "def" });
  assert.deepEqual(credentialFrom({ credential: { idToken: "abc" } }), { idToken: "abc", accessToken: null });
  for (const bad of [{ credential: { idToken: "" } }, { credential: { idToken: 5 } }, { credential: {} }, {}, null, undefined, "x", 7]) assert.equal(credentialFrom(bad), null);
});

const nativeWin = FirebaseAuthentication => ({ Capacitor: { isNativePlatform: () => true, Plugins: { FirebaseAuthentication } } });

test("nativeGoogleCredential asks the plugin without signing in natively and returns the tokens", async () => {
  let asked;
  const win = nativeWin({ signInWithGoogle: async o => { asked = o; return { credential: { idToken: "T", accessToken: "A" } }; } });
  assert.deepEqual(await nativeGoogleCredential(win), { idToken: "T", accessToken: "A" });
  assert.deepEqual(asked, { skipNativeAuth: true });
});

test("nativeGoogleCredential is null when the person cancels, the plugin fails, or this is the website", async () => {
  assert.equal(await nativeGoogleCredential(nativeWin({ signInWithGoogle: async () => { throw new Error("cancelled"); } })), null);
  assert.equal(await nativeGoogleCredential(nativeWin({ signInWithGoogle: async () => ({}) })), null);
  assert.equal(await nativeGoogleCredential({}), null);
});

test("nativeSignOut never throws", async () => {
  await nativeSignOut({});
  await nativeSignOut(nativeWin({ signOut: async () => { throw new Error("x"); } }));
  let n = 0; await nativeSignOut(nativeWin({ signOut: async () => { n++; } })); assert.equal(n, 1);
});
