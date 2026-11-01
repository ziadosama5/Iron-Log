import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_VERSION, newerVersion, shouldCheck } from "../public/app-update.js";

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

test("APP_VERSION is a positive whole number", () => {
  assert.ok(Number.isInteger(APP_VERSION) && APP_VERSION >= 3);
});
