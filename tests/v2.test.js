// V2 ("Living Barbell", everywhere except /classic): the named parts are all drawn, the older design stays reachable, every string has Arabic.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadLayout, buildCtx, SCREENS } from "../public/looks/layout.js";
import { loadText } from "../public/looks/forge.js";
import { pictureSvg } from "../public/looks/forge-art.js";
import { loadOf } from "../public/plates.js";
import { COMPARE } from "../public/recap.js";
import { LOOKS, cleanLook, savedLookOf, accentPresetsFor, accentForV2, envFor } from "../public/looks.js";
import { deriveAccent, contrast } from "../public/theme-tools.js";
import { AR } from "../public/lang-ar.js";
import { t, tn, nameOf } from "../public/i18n.js";

const index = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const mark = names => Object.fromEntries(names.map(n => [n, `<i data-act="mark-${n}">x</i>`]));
const once = (html, names) => { for (const n of names) assert.equal(html.split(`data-act="mark-${n}"`).length - 1, 1, n); };
const F = await loadLayout("forge"), ctx = o => buildCtx({ t, tn, nameOf, ...o });
const HOSTILE = '<img src=x onerror=1>"';

test("V2 is never offered, saved or restored as a look", () => {
  assert.ok(!LOOKS.includes("forge")); assert.equal(cleanLook("forge"), "classic"); assert.equal(savedLookOf("forge"), null);
  assert.match(index, /const V2=location\.pathname!=="\/classic"/);
  assert.match(index, /old=location\.pathname==="\/classic",k=old\?null:"forge"/);
});
test("the colour of the older design comes along", () => {
  const same = [["classic", "green", "#2f9e44"], ["carbon", "#123456", "#123456"], [null, "gold", "#f0a500"]], own = [["classic", "plate"], [null, null], ["bogus", "x"]];
  for (const [l, a, hex] of same) assert.equal(accentForV2(l, a), hex);
  for (const [l, a] of own) assert.equal(accentForV2(l, a), "#f2bd1d");
  assert.equal(accentForV2("carbon", "#ff7a2f"), "#ff7a2f"); assert.equal(accentForV2("bloom", "#c2255c"), "#e0457b"); assert.equal(accentForV2("bloom", null), "#e0457b");
});
test("every builder is a known screen", () => { for (const k of Object.keys(F)) assert.ok(SCREENS.includes(k), k); assert.ok(F["workout.screen"] && F["workout.done"]); });
test("the exercise card draws each part once", () => {
  const parts = ["nameHtml", "tagsHtml", "demoHtml", "avoidHtml", "lastHtml", "adviceHtml", "setsHtml", "optionsHtml", "doneHtml"];
  const c = { ...mark(parts), ei: 0, ex: "Bench Press", bw: false, weight: "62.5" };
  const html = F.workout(ctx(c)); once(html, parts);
  assert.match(html, /20 kg bar, each side 20 \+ 1\.25/); assert.ok(!html.includes("fnext"));
  assert.match(F.workout(ctx({ ...c, met: true, next: "Squat" })), /data-act="done-ex"[^>]*>Next: Squat/);
  assert.match(F.workout(ctx({ ...c, met: true, next: "" })), /Finish workout/);
  assert.ok(!F.workout(ctx({ ...c, ex: HOSTILE, next: HOSTILE, met: true })).includes("<img"));
});
test("the workout screen keeps every part and a way out", () => {
  const parts = ["dayRow", "chipsHtml", "mainHtml", "addsHtml", "cardioHtml"], html = F["workout.screen"](ctx({ ...mark(parts), dayName: HOSTILE, mins: null, doneN: 0, total: 3 }));
  once(html, parts); assert.match(html, /data-act="wk-close"/); assert.ok(!html.includes("<img"));
});
const todayParts = ["dateHtml", "heroHtml", "deloadHtml", "hintHtml", "journeyHtml", "cardioHtml", "foodHtml"];
const day = { id: "d1", name: "Push", count: 3, last: "", muscles: ["Chest"], exNames: ["Bench Press"] };
const today = o => ({ ...mark(todayParts), dayPickerHtml: '<i data-act="picker"></i>', hasDays: true, days: [day, { ...day, id: "d2", name: "Pull" }], next: day, streak: { thisWeek: 1, target: 3, weeks: 2 }, ...o });
test("Today draws every part once: start, resume, finished, no days, switching", () => {
  for (const o of [{}, { active: { name: "Push", done: 1, total: 3, sets: 2, muscles: [] } }, { active: { name: "Push", done: 3, total: 3, sets: 9, complete: true, muscles: ["Chest"] } }, { hasDays: false, next: null, days: [] }, { switching: true }]) once(F.today(ctx(today(o))), todayParts);
  const s = F.today(ctx(today())); for (const a of ['data-act="start-day" data-id="d1"', 'data-act="start-day" data-id="d2"', 'data-act="start-free"']) assert.ok(s.includes(a), a);
  assert.match(F.today(ctx(today({ active: { name: "P", done: 0, total: 1, sets: 0, muscles: [] } }))), /data-act="wk-resume"/);
  assert.match(F.today(ctx(today({ switching: true }))), /data-act="picker"/);
  assert.ok(!F.today(ctx(today({ next: { ...day, name: HOSTILE, exNames: [HOSTILE] } }))).includes("<img"));
});
test("Overview keeps its cards and the finished screen copes with an empty workout", () => {
  const parts = ["statsHtml", "yearHtml", "weightHtml", "trainingHtml", "caloriesHtml", "strengthHtml"];
  once(F["progress.overview"](ctx({ ...mark(parts), levels: { Chest: 1 }, setsByMuscle: { Chest: 3 } })), parts); once(F["progress.overview"](ctx(mark(parts))), parts);
  const html = F["workout.done"](ctx({ kgMoved: 0, sets: 0, minutes: null, xp: 0, prs: [HOSTILE], levels: {}, dayName: HOSTILE, dateLabel: "d" }));
  assert.ok(!/NaN|undefined|<img/.test(html)); assert.match(html, /recap-share/);
});
test("the load in words is honest about the bar, leftovers and assistance", () => {
  const say = (w, kind) => loadText(loadOf(w, { kind }), { t });
  assert.equal(say(20, "barbell"), "Just the 20 kg bar"); assert.equal(say(61, "barbell"), "20 kg bar, each side 20 · 1 kg left over");
  assert.equal(say(180, "barbell"), "20 kg bar, each side 3×25 + 5"); assert.equal(say(15, "barbell"), "Lighter than a 20 kg bar"); assert.equal(say(0, "barbell"), ""); assert.equal(say(-20, "belt"), "20 kg of help"); assert.equal(say(0, "belt"), "Just your body"); assert.equal(say(20, "stack"), "");
});
test("the share picture has no page variables left in it", () => assert.ok(!pictureSvg(loadOf(180, { kind: "barbell" }), "#f2bd1d").includes("var(")));
test("accents stay readable, and names built at run time have Arabic", () => {
  for (const mode of ["light", "dark"]) for (const p of accentPresetsFor("forge")) { const e = envFor("forge")[mode], d = deriveAccent(p.hex, mode, e.surface, e.bg);
    assert.ok(contrast(d.accent, e.surface) >= 4.5 && contrast(d.ink, d.accent) >= 4.5, mode + p.id); assert.ok(Math.max(contrast("#111214", p.hex), contrast("#ffffff", p.hex)) >= 4.5, p.id); }
  for (const k of [...COMPARE.map(c => c.name), ...accentPresetsFor("forge").map(p => p.name), "In progress", "Workout complete", "Resume workout", "See your recap", "Up next", "Planned for today", "Minutes", "Sets"]) assert.ok(AR.ui[k], k);
});
