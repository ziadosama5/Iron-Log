// The Iron Log mark: a barbell bent into a tick (iron + logged). Writes every icon file from this one drawing.
//   node tools/build-icons.mjs        (needs Edge or Chrome and `cd tests-ui && npm install`, used only to turn SVG into PNG)
// The same two arms are used in the page (`markSvg` output pasted by --page), so the launch screen can bend the bar.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const YELLOW = "#f2bd1d", INK = "#141517";

// One arm lying along +x from the bend at 0,0: bar, big plate, small plate, end of the bar.
const plate = (x, w, h, r) => `<rect x="${x}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}"/>`;
const bar = (to) => `<path d="M0 -23H${to}V23H0A23 23 0 0 1 0 -23Z"/>`, nub = x => `<path d="M${x} -23H${x + 8}A23 23 0 0 1 ${x + 8} 23H${x}Z"/>`;
const SHORT = bar(78) + plate(89, 46, 178, 14) + plate(145, 34, 118, 12) + nub(190);
const LONG = bar(272) + plate(283, 46, 226, 14) + plate(339, 34, 140, 12) + nub(384);
export const arms = `<g class="mk-a" transform="rotate(-135)">${SHORT}</g><g class="mk-b" transform="rotate(-50)">${LONG}</g>`;

// The outline points of the bent mark, for centring it optically: the smallest circle around it (what round launcher masks need).
function circle() {
  const P = [], add = (deg, pts) => { const a = deg * Math.PI / 180; for (const [x, y] of pts) P.push([x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); };
  const box = (x0, x1, h) => [[x0, -h / 2], [x1, -h / 2], [x0, h / 2], [x1, h / 2]];
  add(-135, [...box(89, 135, 178), ...box(145, 179, 118), [221, 0]]); add(-50, [...box(283, 329, 226), ...box(339, 373, 140), [415, 0]]); P.push([0, 23], [0, 32]);
  let c = [0, 0]; for (let i = 1; i < 20000; i++) { const f = P.reduce((a, b) => (Math.hypot(b[0] - c[0], b[1] - c[1]) > Math.hypot(a[0] - c[0], a[1] - c[1]) ? b : a)); c = [c[0] + (f[0] - c[0]) / (i + 1), c[1] + (f[1] - c[1]) / (i + 1)]; }
  return { c, r: Math.max(...P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) };
}
const { c: C, r: R } = circle();
// radius = how much of the 512 square the mark's circle may use
export const glyph = (radius, fill = INK, cx = 256, cy = 256) => { const k = radius / R; return `<g fill="${fill}" transform="translate(${(cx - C[0] * k).toFixed(1)} ${(cy - C[1] * k).toFixed(1)}) scale(${k.toFixed(4)})">${arms}</g>`; };
export const svg = (inner, w = 512, h = 512) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`;
const BIG = 222, SAFE = 198;   // free-standing icon / inside a round launcher mask
const rounded = svg(`<rect width="512" height="512" rx="112" fill="${YELLOW}"/>${glyph(BIG)}`), square = svg(`<rect width="512" height="512" fill="${YELLOW}"/>${glyph(BIG - 8)}`);
const masked = svg(`<rect width="512" height="512" fill="${YELLOW}"/>${glyph(SAFE)}`), round = svg(`<circle cx="256" cy="256" r="256" fill="${YELLOW}"/>${glyph(SAFE + 8)}`), bare = svg(glyph(240));

if (process.argv.includes("--page")) { console.log(glyph(BIG, "currentColor")); process.exit(0); }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(path.join(root, "tests-ui", "package.json"))("playwright-core");
  const browser = await chromium.launch({ channel: process.env.UI_BROWSER || "msedge", headless: false, args: ["--headless=new"] }), page = await browser.newPage({ viewport: { width: 1950, height: 1950 } });
  const put = (f, s) => fs.writeFileSync(path.join(root, f), s);
  const png = async (f, s, w, h = w) => { await page.setContent(`<style>*{margin:0}svg{display:block;width:${w}px;height:${h}px}</style>${s}`); put(f, await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } })); };
  put("public/logo-mark.svg", rounded); put("brand/iron-log-icon-rounded.svg", rounded); put("brand/iron-log-icon-square.svg", square); put("brand/iron-log-mark.svg", bare);
  await png("public/icon-192.png", rounded, 192); await png("public/icon-512.png", rounded, 512); await png("public/icon-maskable-512.png", masked, 512); await png("public/apple-touch-icon.png", square, 180);
  await png("brand/iron-log-icon-1024.png", square, 1024); await png("brand/iron-log-mark-1024.png", bare, 1024); await png("brand/play-store-icon-512.png", square, 512);
  // the wordmark files keep their lettering; only the mark in front of it changes
  for (const n of ["iron-log-logo", "iron-log-logo-white"]) { const s = fs.readFileSync(path.join(root, "brand", n + ".svg"), "utf8"), text = s.slice(s.lastIndexOf("<g fill=")), out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1697 512" width="1697" height="512"><rect width="512" height="512" rx="112" fill="${YELLOW}"/>${glyph(BIG).replace("<g fill=", '<g data-mark="" fill=')}\n${text}`; put(`brand/${n}.svg`, out); await png(`brand/${n}.png`, out, 1697, 512); }
  const res = "capacitor/android/app/src/main/res/";
  for (const [d, n, m] of [["mdpi", 48, 82], ["hdpi", 72, 123], ["xhdpi", 96, 164], ["xxhdpi", 144, 246], ["xxxhdpi", 192, 328]]) { await png(`${res}mipmap-${d}/ic_launcher.png`, rounded, n); await png(`${res}mipmap-${d}/ic_launcher_round.png`, round, n); await png(`${res}mipmap-${d}/ic_maskable.png`, masked, m); }
  const splash = (w, h) => svg(`<rect width="${w}" height="${h}" fill="${YELLOW}"/>${glyph(Math.min(w, h) * .2, INK, w / 2, h / 2)}`, w, h);
  for (const [d, a, b] of [["mdpi", 480, 320], ["hdpi", 800, 480], ["xhdpi", 1280, 720], ["xxhdpi", 1600, 960], ["xxxhdpi", 1920, 1280]]) { await png(`${res}drawable-land-${d}/splash.png`, splash(a, b), a, b); await png(`${res}drawable-port-${d}/splash.png`, splash(b, a), b, a); }
  await png(`${res}drawable/splash.png`, splash(480, 320), 480, 320);
  put(res + "values/ic_launcher_background.xml", `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F2BD1D</color>\n</resources>\n`);
  await browser.close(); console.log("icons written");
}
