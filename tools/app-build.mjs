// Pure helpers of the standalone-app build (tools/build-app.mjs). No file or network access here, so they are unit-tested.
import { createHash } from "node:crypto";

const FIREBASE = /https:\/\/www\.gstatic\.com\/firebasejs\/10\.12\.2\/([\w.-]+\.js)/g;

// Every Firebase SDK file the page imports comes from the local folder instead of Google's server.
export function rewriteFirebaseImports(js, localBase) {
  return js.replace(FIREBASE, (_, file) => localBase + file);
}

// exercise-gifs.js: the picture base points at the bundled folder ("" turns every picture off).
export function rewriteDemoBase(js, base = "./demos/") {
  const re = /export const DEMO_BASE = "[^"]*";/;
  if (!re.test(js)) throw new Error("DEMO_BASE line not found in exercise-gifs.js");
  return js.replace(re, `export const DEMO_BASE = "${base}";`);
}

const FONT_LINKS = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2[^"]*">/;
const SW_BLOCK = 'if ("serviceWorker" in navigator) {';

// index.html: local fonts instead of Google Fonts, no service worker (the files are local), and a flag the page can read.
export function prepareHtml(html) {
  if (!html.includes(SW_BLOCK)) throw new Error("service worker block not found in index.html");
  if (!html.includes("<head>")) throw new Error("<head> not found in index.html");
  if (!FONT_LINKS.test(html)) throw new Error("Google Fonts links not found in index.html");
  return html.replace(FONT_LINKS, '<link rel="stylesheet" href="./fonts/fonts.css">')
    .replace(SW_BLOCK, "if (false) {")
    .replace("<head>", "<head><script>window.__APP__=true</script>");
}

// The pictures the app needs: the animation and the still of every exercise that has one.
export function demoFiles(gifs) {
  const ids = new Set(Object.values(gifs).filter(Boolean));
  return [...ids].sort().flatMap(id => [`images/${id}.jpg`, `videos/${id}.gif`]).sort();
}

export const fontUrlsOf = css => [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]);
export const fontFileName = url => createHash("sha1").update(url).digest("hex").slice(0, 8) + ".woff2";
export const localFontCss = css => css.replace(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g, (_, u) => `url(./${fontFileName(u)})`);
