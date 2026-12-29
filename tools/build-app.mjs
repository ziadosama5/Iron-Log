// Builds capacitor/www/ for the standalone Android app from public/.
//   node tools/build-app.mjs --demos <checkout of hasaneyldrm/exercises-dataset at the pinned commit>
//   node tools/build-app.mjs --no-demos        (no pictures: DEMO_BASE = "")
// Downloads (Firebase SDK, Google Fonts) are cached in tools/vendor-cache/ (git-ignored).
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rewriteFirebaseImports, rewriteDemoBase, prepareHtml, demoFiles, fontUrlsOf, fontFileName, localFontCss } from "./app-build.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const demosDir = arg("--demos"), noDemos = process.argv.includes("--no-demos");
if (!demosDir && !noDemos) { console.error("Pass --demos <dataset checkout> or --no-demos"); process.exit(1); }
const out = path.resolve(arg("--out") || path.join(root, "capacitor", "www")), cache = path.join(root, "tools", "vendor-cache");
const SKIP = new Set(["sw.js", "well-known", "version.json"]);   // no service worker in the app; version.json is the website's
const CHROME = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";

const mkdir = p => fs.mkdirSync(p, { recursive: true });
async function download(url, file, headers) {
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const r = await fetch(url, { headers }); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer()); mkdir(path.dirname(file)); fs.writeFileSync(file, buf); return buf;
}
function copyTree(src, dst) {
  mkdir(dst);
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.endsWith(".apk")) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyTree(s, d) : fs.copyFileSync(s, d);
  }
}
const size = dir => fs.readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(dir, e.name)) : fs.statSync(path.join(dir, e.name)).size), 0);

fs.rmSync(out, { recursive: true, force: true });
copyTree(path.join(root, "public"), out);

// pages and modules: Firebase from the local folder, the app flag, no service worker, local fonts
const indexSrc = fs.readFileSync(path.join(out, "index.html"), "utf8");
const fontHref = indexSrc.match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)"/)[1].replace(/&amp;/g, "&");
fs.writeFileSync(path.join(out, "index.html"), rewriteFirebaseImports(prepareHtml(indexSrc), "./vendor/firebase/"));

// the Firebase SDK files
const sdkNames = [...new Set([...indexSrc.matchAll(/firebasejs\/10\.12\.2\/([\w.-]+\.js)/g)].map(m => m[1]))];
mkdir(path.join(out, "vendor", "firebase"));
for (const n of sdkNames) {
  const buf = await download(`https://www.gstatic.com/firebasejs/10.12.2/${n}`, path.join(cache, "firebase", n));
  fs.writeFileSync(path.join(out, "vendor", "firebase", n), rewriteFirebaseImports(buf.toString("utf8"), "./"));
}

// fonts: the Google Fonts sheet read as a recent Chrome (woff2), every file saved next to a local fonts.css
const cssBuf = await download(fontHref, path.join(cache, "fonts-" + createHash("sha1").update(fontHref).digest("hex").slice(0, 10) + ".css"), { "user-agent": CHROME });
const css = cssBuf.toString("utf8");
mkdir(path.join(out, "fonts"));
for (const u of fontUrlsOf(css)) fs.writeFileSync(path.join(out, "fonts", fontFileName(u)), await download(u, path.join(cache, "fonts", fontFileName(u))));
fs.writeFileSync(path.join(out, "fonts", "fonts.css"), localFontCss(css));

// pictures
const gifsFile = path.join(out, "exercise-gifs.js");
const gifsSrc = fs.readFileSync(gifsFile, "utf8");
const { GIFS } = await import(pathToFileURL(path.join(root, "public", "exercise-gifs.js")).href);
fs.writeFileSync(gifsFile, rewriteDemoBase(gifsSrc, noDemos ? "" : "./demos/"));
if (!noDemos) {
  const files = demoFiles(GIFS), missing = [];
  for (const f of files) {
    const s = path.join(demosDir, f);
    if (!fs.existsSync(s)) { missing.push(f); continue; }
    mkdir(path.dirname(path.join(out, "demos", f))); fs.copyFileSync(s, path.join(out, "demos", f));
  }
  if (missing.length) { console.error(`Missing ${missing.length} picture files, e.g. ${missing.slice(0, 3).join(", ")}`); process.exit(1); }
  console.log(`pictures: ${files.length} files`);
}
console.log(`built ${out}: ${(size(out) / 1048576).toFixed(1)} MB`);
