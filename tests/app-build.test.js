import { test } from "node:test";
import assert from "node:assert/strict";
import { rewriteFirebaseImports, rewriteDemoBase, prepareHtml, demoFiles, localFontCss, fontUrlsOf } from "../tools/app-build.mjs";

test("rewriteFirebaseImports points every Firebase 10.12.2 file at the local folder and touches nothing else", () => {
  const js = 'import{a}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";import { b } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"; fetch("https://example.test/x.js")';
  const out = rewriteFirebaseImports(js, "./vendor/firebase/");
  assert.ok(out.includes('from"./vendor/firebase/firebase-app.js"'));
  assert.ok(out.includes('from "./vendor/firebase/firebase-auth.js"'));
  assert.ok(out.includes('"https://example.test/x.js"'));
  assert.ok(!out.includes("gstatic.com"));
});

test("rewriteDemoBase switches the picture base to the bundled folder and fails loudly when the line is not there", () => {
  const js = 'export const DEMO_BASE = "https://cdn.jsdelivr.net/gh/x/y@abc/";\nconst a = 1;';
  assert.equal(rewriteDemoBase(js), 'export const DEMO_BASE = "./demos/";\nconst a = 1;');
  assert.equal(rewriteDemoBase(js, ""), 'export const DEMO_BASE = "";\nconst a = 1;');
  assert.throws(() => rewriteDemoBase("const nothing = 1;"), /DEMO_BASE/);
});

test("prepareHtml removes the Google Fonts links, adds the local font sheet, turns the service worker off and marks the page as the app", () => {
  const html = '<head><link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=A&display=swap">\n</head><script>\nif ("serviceWorker" in navigator) {\n x }\n</script>';
  const out = prepareHtml(html);
  assert.ok(!out.includes("fonts.googleapis.com"));
  assert.ok(out.includes('<link rel="stylesheet" href="./fonts/fonts.css">'));
  assert.ok(out.includes("if (false) {"));
  assert.ok(out.includes("window.__APP__=true"));
  assert.throws(() => prepareHtml("<head></head>"), /service worker/i);
});

test("demoFiles lists the gif and the still of every picture id, skips nulls and repeats", () => {
  assert.deepEqual(demoFiles({ A: "0001-abc", B: null, C: "0001-abc", D: "0002-def" }), ["images/0001-abc.jpg", "images/0002-def.jpg", "videos/0001-abc.gif", "videos/0002-def.gif"]);
});

test("fontUrlsOf reads the font file addresses of a Google Fonts sheet and localFontCss points them at local files", () => {
  const css = "@font-face{font-family:'A';src:url(https://fonts.gstatic.com/s/a/v1/x.woff2) format('woff2');}\n@font-face{font-family:'B';src:url(https://fonts.gstatic.com/s/b/v2/y.woff2) format('woff2');}";
  assert.deepEqual(fontUrlsOf(css), ["https://fonts.gstatic.com/s/a/v1/x.woff2", "https://fonts.gstatic.com/s/b/v2/y.woff2"]);
  const local = localFontCss(css);
  assert.ok(!local.includes("gstatic.com"));
  assert.match(local, /url\(\.\/[0-9a-f]{8}\.woff2\)/);
  assert.equal(localFontCss(css), local, "the same sheet always maps to the same file names");
});
