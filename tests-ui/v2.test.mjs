// UI tests of V2 (the main address): the real page with stubbed Firebase. Run: cd tests-ui && node --test v2.test.mjs
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), PORT = 5099;
let server, browser;
before(async () => {
  server = spawn(process.execPath, [path.join(root, "tools/screenshot-harness/run.cjs"), path.join(root, "public"), path.join(root, "tools/screenshot-harness"), String(PORT)], { stdio: "ignore" });
  await new Promise(r => setTimeout(r, 1500));
  browser = await chromium.launch({ channel: process.env.UI_BROWSER || "msedge", headless: false, args: ["--headless=new"] });
});
after(async () => { await browser?.close(); server?.kill(); });
async function open(query = "", { w = 390, h = 844, at = "/", init, motion = "no-preference", block, ua } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: "block", reducedMotion: motion, ...(ua ? { userAgent: ua } : {}) });
  await ctx.addInitScript('localStorage.setItem("ironlog.journey","skip")'); if (init) await ctx.addInitScript(init);
  if (block) await ctx.route(block, r => r.abort());
  const page = await ctx.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (/look builder failed|look module failed/.test(m.text())) errors.push(m.text()); });
  await page.goto(`http://localhost:${PORT}${at}?friends=1&ch=1&mine=1&${query}`);
  await page.waitForSelector(".tabbar:not([hidden])"); await page.waitForTimeout(1100);
  return { page, ctx, errors };
}
const log = p => p.click('#openset [data-act="add-set"]');
const rows = p => p.locator("#open-card .srow:not(.open):not(.plan)").count();
const wk = p => p.evaluate(() => document.body.classList.contains("wk-open"));

describe("V2", { concurrency: 4 }, () => {
  test("the older design at /classic keeps its own look and colour", async () => {
    const { page, ctx, errors } = await open("", { init: 'if(!localStorage.getItem("ironlog.look")){localStorage.setItem("ironlog.look","carbon");localStorage.setItem("ironlog.accent","#4da3ff")}' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.look), "forge");
    await page.click('[data-tab="me"]'); await page.locator("#accent-swatches .swatch").nth(2).click();
    assert.equal(await page.locator("#look-tiles").isVisible(), false);
    assert.deepEqual(await page.evaluate(() => ["ironlog.look", "ironlog.accent", "ironlog.accent.v2"].map(k => localStorage.getItem(k))), ["carbon", "#4da3ff", "#e0457b"]);
    await page.goto(`http://localhost:${PORT}/classic?friends=1&mine=1`); await page.waitForTimeout(1100);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.look), "carbon"); assert.equal(await page.locator(".fmain").count(), 0);
    assert.deepEqual(errors, []); await ctx.close();
  });
  for (const [w, h] of [[360, 640], [390, 844]]) for (const lang of ["en", "ar"]) for (const theme of ["light", "dark"])
    test(`a set is logged and the next exercise reached without scrolling: ${w}x${h} ${lang} ${theme}`, async () => {
      const { page, ctx, errors } = await open(`lang=${lang}&theme=${theme}`, { w, h }); await page.click(".fgo"); await page.waitForTimeout(700);
      const seen = sel => page.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.left + r.width / 2; return scrollY === 0 && [r.top + 3, r.bottom - 3].every(y => { const n = document.elementFromPoint(x, y); return n && (n === e || e.contains(n)); }); }, sel);
      assert.ok(await seen('#openset [data-act="add-set"]'), "Log set");
      for (let i = 0; i < 3; i++) { await log(page); await page.waitForTimeout(350);
        let ok = false; for (let k = 0; k < 20 && !(ok = await seen('#openset [data-act="add-set"]')); k++) await page.waitForTimeout(100);   // a busy computer settles later
        assert.ok(ok, "Log set after " + (i + 1)); }
      assert.ok(await seen(".fnext"), "Next"); await page.click(".fnext"); await page.waitForTimeout(400);
      assert.equal(await page.locator("#fstage").getAttribute("data-ex"), "Overhead Press"); assert.ok(await seen(".fclose"));
      assert.deepEqual(errors, []); await ctx.close();
    });
  test("when V2's screens cannot load, a workout still has the header and tab bar", async () => {
    const { page, ctx } = await open("", { block: "**/looks/forge.js" }); await page.locator('[data-act="start-day"]').first().click(); await page.waitForTimeout(600);
    assert.ok(await page.locator("#open-card").isVisible()); assert.ok(await page.locator(".tabbar").isVisible()); await ctx.close();
  });
  test("See your recap opens the recap after looking at an exercise, from Today and from inside", async () => {
    const { page, ctx } = await open(); await page.click(".fgo"); await page.waitForTimeout(400); await log(page);
    for (let i = 0; i < 3; i++) { await page.waitForTimeout(250); await page.click(".donebtn"); }
    await page.waitForTimeout(500); assert.ok(!/min/.test(await page.locator(".ftime").textContent()), "the clock stops when it is finished");
    const peek = async () => { await page.locator('[data-act="jump-ex"]').first().click(); await page.waitForTimeout(200); assert.equal(await page.locator(".frecap").count(), 0); };
    await peek(); await page.click('#view-log [data-act="wk-resume"]'); await page.waitForTimeout(300); assert.ok(await page.locator(".frecap").isVisible(), "from inside");
    await peek(); await page.click(".fclose"); await page.waitForTimeout(400); await page.click(".fgo"); await page.waitForTimeout(400); assert.ok(await page.locator(".frecap").isVisible(), "from Today"); await ctx.close();
  });
  test("Back after Change day shows Today with Resume", async () => {
    const { page, ctx } = await open(); await page.click(".fgo"); await page.waitForTimeout(500); await page.click('[data-act="change-day"]'); await page.waitForTimeout(200);
    await page.goBack(); await page.waitForTimeout(400); assert.ok(await page.locator('[data-act="wk-resume"]').isVisible()); await ctx.close();
  });
  test("midnight during a workout leaves no dead Back step", async () => {
    const { page, ctx } = await open(); await page.click(".fgo"); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => !!history.state?.wk), true);
    await page.evaluate(() => { const D = Date; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + 864e5); } static now() { return D.now() + 864e5; } }; document.dispatchEvent(new Event("visibilitychange")); });
    await page.waitForTimeout(900); assert.equal(await wk(page), false); assert.equal(await page.evaluate(() => !!history.state?.wk), false); await ctx.close();
  });
  test("signing out during a workout shows the normal sign-in screen", async () => {
    const { page, ctx } = await open(); await page.click(".fgo"); await page.waitForTimeout(500); await page.evaluate(() => window.__fakeAuth(null)); await page.waitForTimeout(400);
    assert.ok(await page.locator("#view-signin").isVisible()); assert.equal(await wk(page), false); await ctx.close();
  });
  for (const theme of ["light", "dark"]) test("the Log button stays readable while it counts down, in every colour: " + theme, async () => {
    const { page, ctx } = await open("theme=" + theme, { init: 'if(!localStorage.getItem("ironlog.accent.v2"))localStorage.setItem("ironlog.accent.v2","#777777")' }), bad = [];
    for (const c of ["#777777", "#f2bd1d", "#3b82f6", "#8b6cf0", "#e0457b", "#2fa866", "#ff7a2f"]) {
      await page.evaluate(c => localStorage.setItem("ironlog.accent.v2", c), c); await page.reload(); await page.waitForSelector(".fgo"); await page.waitForTimeout(500); await page.click(".fgo"); await page.waitForTimeout(300); await log(page); await page.waitForTimeout(300);
      const r = await page.evaluate(() => { const b = document.querySelector('#openset [data-act="add-set"]'), cs = getComputedStyle(b), px = s => { const x = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d"); x.fillStyle = s; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = p => { const [r, g, b] = p.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, probe = v => { const d = document.createElement("i"); d.style.color = v; b.append(d); const o = getComputedStyle(d).color; d.remove(); return lum(px(o)); };
        const ink = lum(px(cs.color)); return { op: +getComputedStyle(b, "::after").opacity, cr: ["var(--fill)", "var(--dim)"].map(v => { const l = probe(v); return (Math.max(l, ink) + .05) / (Math.min(l, ink) + .05); }) }; });
      if (r.op < 1 || Math.min(...r.cr) < 4.1) bad.push(c + " " + JSON.stringify(r));
    }
    assert.deepEqual(bad, []); await ctx.close();
  });
  test("the launch screen leaves by itself and never blocks a tap; the old colour comes along", async () => {
    const { page, ctx } = await open("", { init: 'localStorage.setItem("ironlog.accent","green")' }); await page.waitForTimeout(400);
    assert.equal(await page.locator("#boot").count(), 0); assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--fill").trim()), "#2f9e44"); await ctx.close();
  });
  for (const at of ["/v2", "/v2/"]) test(at + " still opens V2", async () => {
    const { page, ctx, errors } = await open("", { at });
    assert.equal(new URL(page.url()).pathname, "/v2"); assert.ok(await page.locator(".fgo").isVisible()); assert.deepEqual(errors, []); await ctx.close();
  });
  for (const lang of ["en", "ar"]) test("an Android phone is offered the app once on Today and always on Me: " + lang, async () => {
    const { page, ctx, errors } = await open("lang=" + lang, { w: 360, h: 640, ua: "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36" });
    const card = page.locator(".apkcard"); assert.equal(await card.locator("a").getAttribute("href"), "/app.html"); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await card.locator("button").click(); assert.equal(await card.count(), 0); await page.reload(); await page.waitForSelector(".fgo"); await page.waitForTimeout(600); assert.equal(await card.count(), 0);
    await page.click('[data-tab="me"]'); assert.ok(await page.locator("#apk-row").isVisible()); assert.deepEqual(errors, []); await ctx.close();
  });
  const calls = p => p.evaluate(() => localStorage.getItem("__calls") || "");
  for (const lang of ["en", "ar"]) test("a friend's plan: seen on Today, added to my days, marked used, and the banner goes: " + lang, async () => {
    const { page, ctx, errors } = await open("plans=1&lang=" + lang, { w: 360, h: 640 });
    await page.click(".spbanner"); await page.click('[data-act="sp-use"]'); assert.ok(!(await calls(page)).includes("setDoc:program"), "nothing changes before the choice");
    await page.click('[data-act="sp-add"]'); await page.waitForTimeout(500); assert.equal(await page.locator(".fdaycard").count(), 4); await page.click('[data-tab="today"]'); await page.waitForTimeout(300); assert.equal(await page.locator(".spbanner:visible").count(), 0); await page.click('[data-tab="plan"]');
    const c = await calls(page); assert.match(c, /setDoc:program/); assert.match(c, /update:plans\/u2_u1.*used/); assert.equal((await page.locator(".fdaycard .dayname").first().textContent()).length > 0, true); assert.deepEqual(errors, []); await ctx.close();
  });
  test("a friend's plan can replace my days, or be removed without touching them", async () => {
    let o = await open("plans=1"); await o.page.click(".spbanner"); await o.page.click('[data-act="sp-use"]'); await o.page.click('[data-act="sp-replace"]'); await o.page.waitForTimeout(400); assert.equal(await o.page.locator(".fdaycard").count(), 2); assert.match(await o.page.locator(".fdaycard").first().textContent(), /Full Body A/); await o.ctx.close();
    o = await open("plans=1"); await o.page.click(".spbanner"); await o.page.click('[data-act="sp-drop"]'); await o.page.waitForTimeout(300); const c = await calls(o.page); assert.match(c, /delete:plans\/u2_u1/); assert.ok(!c.includes("setDoc:program")); await o.ctx.close();
  });
  test("building a plan for a friend: answers, swap, remove, message, send", async () => {
    const { page, ctx, errors } = await open(""); await page.click('[data-tab="plan"]'); await page.click('[data-act="open-plansheet"]'); await page.click('#plansheet [data-act="sp-new"]'); await page.click('[data-act="sp-pick"]');
    await page.click('[data-k="daysPerWeek"][data-v="2"]'); await page.click('[data-k="gym"][data-v="home"]'); await page.click('[data-act="sp-build"]'); assert.equal(await page.locator(".spday").count(), 2);
    const first = page.locator(".spday .exlist .t").first(), was = await first.textContent(), n = await page.locator(".spday .exlist li").count(); await page.locator('[data-act="sp-swap"]').first().click(); assert.notEqual(await first.textContent(), was);
    await page.locator('[data-act="sp-rm-ex"]').first().click(); assert.equal(await page.locator(".spday .exlist li").count(), n - 1); await page.fill("#sp-title", "Zed <b>starts</b>"); await page.fill("#sp-note", "Go slow");
    await page.click('[data-act="sp-send"]'); await page.waitForTimeout(400); const c = await calls(page); assert.match(c, /set:plans\/u1_u2:/); assert.match(c, /Zed <b>starts<\/b>/); assert.match(c, /Go slow/); assert.ok(!c.includes("setDoc:program"), "my own days stay as they are");
    assert.ok(await page.locator(".fduel").isVisible()); assert.deepEqual(errors, []); await ctx.close();
  });
  test("my bar and plates change the drawing and are saved with the other settings", async () => {
    const { page, ctx } = await open(""); await page.click('[data-tab="plan"]'); await page.click('#pills [data-view="gym"]'); assert.equal(await page.locator('.rackshow [data-side="r"].p20').count(), 2);
    await page.click('[data-act="rack-plate"][data-v="25"]'); await page.click('[data-act="rack-bar"][data-v="10"]'); assert.equal(await page.locator('.rackshow [data-side="r"].p25').count(), 1);
    assert.match(await calls(page), /setDoc:settings:.*seenBadges.*rack.*bar[^0-9]*10/); await ctx.close();
  });
  test("a reload with a sheet open during a workout leaves no extra Back step", async () => {
    const { page, ctx, errors } = await open("now=1"); await page.click('[data-act="wk-resume"]'); await page.waitForTimeout(500); await page.click("#open-card .ex-name"); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => !!history.state.exinfo), true);
    await page.reload(); await page.waitForSelector(".tabbar", { state: "attached" }); await page.waitForTimeout(1300); assert.equal(await page.evaluate(() => !!(history.state && history.state.wk)), true); assert.equal(await wk(page), true, "the workout is still open");
    await page.goBack(); await page.waitForTimeout(500); assert.equal(await wk(page), false); assert.ok(await page.locator(".ftoday").isVisible()); assert.deepEqual(errors, []); await ctx.close();
  });
  test("a bodyweight workout ends on reps, not on 0 kg", async () => {
    const { page, ctx, errors } = await open(""); await page.click('[data-act="start-free"]'); await page.waitForTimeout(400); await page.locator('.fadds button').first().click(); await page.fill("#ex-search", "Push-up"); await page.waitForTimeout(300); await page.locator("#ex-results button").first().click(); await page.waitForTimeout(500);
    for (let i = 0; i < 3; i++) { await page.locator('#openset input[data-f="r"]').fill("12"); await log(page); await page.waitForTimeout(250); } await page.locator('[data-act="done-ex"]').first().click(); await page.waitForTimeout(1500);
    assert.equal((await page.locator(".fbig").textContent()).trim(), "36reps with your own body"); assert.deepEqual(errors, []); await ctx.close();
  });
  // What the Android app does: it says how much room the clock, notch and gesture line take before the page draws.
  const NOTCH = 'window.IronBars={insets:()=>"44,0,24,0",setDark:v=>(window.__dark=v)};window.Capacitor={isNativePlatform:()=>true}';
  for (const [w, h] of [[360, 688], [390, 852]]) test("full screen with a notch: nothing sits under the clock or the gesture line " + w, async () => {
    const { page, ctx, errors } = await open("now=1&theme=dark", { w, h, init: NOTCH });
    const top = s => page.evaluate(q => document.querySelector(q).getBoundingClientRect().top, s), gap = s => page.evaluate(q => innerHeight - document.querySelector(q).getBoundingClientRect().bottom, s);
    assert.equal(await page.evaluate(() => window.__dark), true, "white clock on the dark page"); assert.equal(await top("header"), 44); assert.ok(await gap(".tabbar") >= 24);
    const strip = () => page.evaluate(() => { const s = getComputedStyle(document.body, "::before"); return [s.height, s.backgroundColor === getComputedStyle(document.querySelector("header")).backgroundColor]; });
    assert.deepEqual(await strip(), ["44px", true]); await page.evaluate(() => window.scrollTo(0, 500)); await page.waitForTimeout(100); assert.equal(await top("header"), 44, "stays under the clock while scrolling");
    await page.evaluate(() => window.scrollTo(0, 0)); await page.click('[data-act="wk-resume"]'); await page.waitForTimeout(500);
    const t = await top(".ftop"); assert.ok(t >= 44 && t <= 60, "one gap, not two: " + t); assert.ok(await gap('#openset [data-act="add-set"]') >= 24, "Log set above the gesture line without scrolling");
    await page.click("#open-card .ex-name"); await page.waitForTimeout(500); assert.ok(await top("#exinfo") >= 44); assert.ok(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#exinfo")).paddingBottom)) >= 24);
    assert.deepEqual(errors, []); await ctx.close();
  });
  const app = (version, url = "https://example.test/get") => ({ init: 'window.Capacitor={isNativePlatform:()=>true};localStorage.setItem("ironlog.updateCheck",String(Date.now()));window.open=u=>(window.__opened=u)', version: async r => version === null ? r.abort() : r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ version, url }) }) });
  for (const [name, v, line, button] of [["a newer version can be downloaded", 99, /New version available/, "Download version 99"], ["already the newest", 1, /You have the newest version/, null], ["no connection to the site", null, /Couldn't check/, null]])
    test("Check for updates in the app: " + name, async () => {
      const a = app(v), { page, ctx, errors } = await open("", { init: a.init }); await ctx.route("https://gym-logger-85d4c.web.app/version.json", a.version);
      await page.click('[data-tab="me"]'); assert.match(await page.locator("#update-line").textContent(), /^Version \d+$/); await page.click("#update-row"); await page.waitForFunction(() => document.querySelector("#update-row").getAttribute("aria-busy") === "false");
      assert.match(await page.locator("#update-line").textContent(), line); assert.equal(await page.locator("#update-get").isVisible(), !!button);
      if (button) { assert.equal(await page.locator("#update-get").textContent(), button); assert.ok((await page.locator("#update-get").boundingBox()).height >= 44); await page.click("#update-get"); assert.equal(await page.evaluate(() => window.__opened), "https://example.test/get");
        await page.click('[data-tab="today"]'); await page.click('[data-tab="me"]'); assert.ok(await page.locator("#update-get").isVisible(), "still offered later"); }
      assert.deepEqual(errors, []); await ctx.close();
    });
  test("Check for updates on the website: newest, updating, offline", async () => {
    const sw = found => 'Object.defineProperty(navigator.serviceWorker,"getRegistration",{value:async()=>({installing:null,waiting:null,async update(){' + (found ? 'this.installing={state:"installing",addEventListener(){}}' : "") + '}})})';
    for (const [found, want] of [[false, "You have the newest version"], [true, "Updating…"]]) { const { page, ctx, errors } = await open("", { init: sw(found) }); await page.click('[data-tab="me"]'); assert.equal(await page.locator("#update-line").textContent(), ""); await page.click("#update-row"); await page.waitForTimeout(400);
      assert.equal(await page.locator("#update-line").textContent(), want); assert.equal(await page.locator("#update-get").isVisible(), false);
      if (!found) { await ctx.setOffline(true); await page.click("#update-row"); await page.waitForTimeout(300); assert.match(await page.locator("#update-line").textContent(), /Couldn't check/); } assert.deepEqual(errors, []); await ctx.close(); }
  });
  test("the strip behind the clock follows the theme on the website too", async () => {
    const { page, ctx } = await open("theme=light"); const same = () => page.evaluate(() => document.querySelector('meta[name="theme-color"]').content === getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
    assert.equal(await same(), true); await page.click('[data-tab="me"]'); await page.locator('[data-act="theme-set"][data-v="dark"]').evaluate(b => b.click()); await page.waitForTimeout(200); assert.equal(await same(), true); await ctx.close();
  });
  test("the chalkboard tip is readable in light and dark", async () => {
    for (const theme of ["light", "dark"]) { const { page, ctx } = await open("theme=" + theme); await page.click('[data-tab="progress"]'); await page.click('#pills [data-view="coach"]'); await page.waitForTimeout(300);
      const c = await page.evaluate(() => [...document.querySelectorAll(".fcoach h3+.insight b")].map(b => getComputedStyle(b).color)); assert.ok(c.length > 0); assert.ok(c.every(x => x === "rgb(255, 255, 255)"), theme + c); await ctx.close(); }
  });
  test("two quick taps save two sets while the bar is still moving", async () => {
    const { page, ctx } = await open(); await page.click(".fgo"); await page.waitForTimeout(500);
    await page.evaluate(() => { document.querySelector('[data-act="add-set"]').click(); document.querySelector('[data-act="add-set"]').click(); }); await page.waitForTimeout(400);
    assert.equal(await rows(page), 2); await ctx.close();
  });
  test("closing or going back returns to Today with the workout kept; Resume and reload reopen it", async () => {
    const { page, ctx } = await open(); await page.click(".fgo"); await page.waitForTimeout(500); await log(page);
    await page.goBack(); await page.waitForTimeout(400); assert.equal(await wk(page), false); assert.match(await page.locator(".fmain").textContent(), /In progress/);
    await page.click('[data-act="wk-resume"]'); await page.waitForTimeout(500); assert.equal(await rows(page), 1);
    await page.click(".fclose"); await page.waitForTimeout(400); assert.equal(await wk(page), false);
    assert.equal(await page.evaluate(() => !!(history.state && history.state.wk)), false);
    await page.click('[data-act="wk-resume"]'); await page.waitForTimeout(500);
    await page.click('[data-act="open-exsheet"]'); await page.waitForTimeout(200); await page.goBack(); await page.waitForTimeout(400);
    assert.equal(await wk(page), true, "Back from a sheet stays in the workout"); await ctx.close();
  });
  test("Train this day from the Plan tab opens the workout, and Back leads to Today", async () => {
    const { page, ctx } = await open(); await page.click('[data-tab="plan"]'); await page.waitForTimeout(300);
    await page.locator('[data-act="train-day"]').first().click(); await page.waitForTimeout(700); assert.equal(await wk(page), true);
    await page.goBack(); await page.waitForTimeout(400); assert.equal(await wk(page), false); assert.ok(await page.locator(".fmain").isVisible()); await ctx.close();
  });
  test("the plates follow the weight box; odd values are safe", async () => {
    const { page, ctx, errors } = await open(); await page.click(".fgo"); await page.waitForTimeout(500);
    const plates = () => page.locator('#fstage .fp[data-side="r"]').evaluateAll(a => a.map(x => +x.dataset.kg));
    assert.deepEqual(await plates(), [20, 1.25]);
    await page.click('[data-act="step"][data-f="w"][data-d="2.5"]'); assert.deepEqual(await plates(), [20, 2.5]);
    for (const v of ["", "abc", "-5", "61", "99999"]) await page.fill("#w-0", v);
    assert.ok((await plates()).length <= 9); await page.fill("#w-0", "15"); assert.match(await page.locator(".fload").textContent(), /Lighter/);
    assert.deepEqual(errors, []); await ctx.close();
  });
  test("bodyweight, a hold and my own exercise each get a stage", async () => {
    const { page, ctx, errors } = await open("bw=1"); await page.click('[data-act="start-free"]'); await page.waitForTimeout(400);
    for (const [q, kind] of [["Pull-up", "k-belt"], ["Plank", "k-belt"], ["Zzz my very own lift with a very long name", "k-dumbbell"]]) {
      await page.click('[data-act="open-exsheet"]'); await page.fill("#ex-search", q); await page.waitForTimeout(250); await page.locator('#ex-results [data-act="ex-pick"]').first().click(); await page.waitForTimeout(500);
      assert.equal(await page.locator("#fstage ." + kind).count(), 1, q); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), q);
    }
    assert.deepEqual(errors, []); await ctx.close();
  });
  test("a set can still be edited and deleted", async () => {
    const { page, ctx } = await open(); await page.click(".fgo"); await page.waitForTimeout(400); await log(page); await page.waitForTimeout(300);
    await page.click('[data-act="edit-set"]'); await page.fill("#r-0", "9"); await page.click('[data-act="save-set"]'); assert.match(await page.locator('[data-act="edit-set"]').textContent(), /9/);
    await page.click('[data-act="edit-set"]'); await page.click('#openset [data-act="rm-set"]'); await page.waitForTimeout(200); assert.equal(await rows(page), 0); await ctx.close();
  });
  for (const motion of ["no-preference", "reduce"]) test("finishing shows the recap with the right total: motion " + motion, async () => {
    const { page, ctx, errors } = await open("", { motion }); await page.click(".fgo"); await page.waitForTimeout(400);
    await page.fill("#w-0", "100"); await page.fill("#r-0", "5"); await log(page);
    for (let i = 0; i < 3; i++) { await page.waitForTimeout(250); await page.click(".donebtn"); }
    await page.waitForTimeout(1700); assert.equal((await page.locator(".fbig b").textContent()).trim(), "500"); assert.equal(await page.locator(".frecap [data-act=recap-share]").count(), 1);
    assert.equal(await page.locator(".fconf").count(), 0);
    if (motion === "reduce") assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await page.click(".frecap [data-act=wk-close]"); await page.waitForTimeout(400); assert.match(await page.locator(".fmain").textContent(), /See your recap/);
    assert.deepEqual(errors, []); await ctx.close();
  });
  for (const lang of ["en", "ar"]) test("every section fits a 360 px phone, with full-size targets and text: " + lang, async () => {
    const { page, ctx, errors } = await open("lang=" + lang, { w: 360, h: 640, motion: "reduce" }), bad = [];
    for (const [tab, views] of Object.entries({ today: [], plan: ["days", "gym"], progress: ["overview", "body", "progress", "goals", "coach", "history"], friends: ["friends", "challenges", "find"], me: [] })) {
      await page.click(`[data-tab="${tab}"]`); await page.waitForTimeout(120);
      for (const v of views.length ? views : [null]) { if (v) { await page.click(`.pill[data-view="${v}"]`); await page.waitForTimeout(150); }
        bad.push(...await page.evaluate(n => { const out = [], vis = e => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== "hidden"; };
          if (document.documentElement.scrollWidth > innerWidth) out.push(n + " scrolls sideways");
          for (const b of document.querySelectorAll("main button,.tabbar button")) if (vis(b) && b.getBoundingClientRect().height < 43.5 && !b.closest(".swatches,table")) out.push(n + " small target " + (b.dataset.act || b.textContent));
          for (const e of document.querySelectorAll("main *")) if (vis(e) && !e.closest("svg") && [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11.9) out.push(n + " small text " + e.textContent.trim().slice(0, 20));
          return out; }, v || tab)); }
    }
    assert.deepEqual([...new Set(bad)], []); assert.deepEqual(errors, []); await ctx.close();
  });
});
