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
