import { test } from "node:test";
import assert from "node:assert/strict";
import { stageSvg, weekBar, bodyMap, PLATE_LOOK } from "../public/looks/forge-art.js";
import { loadOf, PLATES } from "../public/plates.js";
import { MUSCLES } from "../public/exercise-library.js";
const count = (s, re) => (s.match(re) || []).length;

test("every plate has a colour and a size", () => { for (const p of PLATES) assert.ok(PLATE_LOOK[p].fill && PLATE_LOOK[p].h > 0, p); });
test("a barbell draws each plate on both sides", () => {
  const s = stageSvg(loadOf(62.5, { kind: "barbell" }), "x");
  assert.equal(count(s, /class="fp /g), 4); assert.equal(count(s, /class="fp [^>]*data-side="l"/g), 2);
});
test("every kind draws, also with an empty, negative or huge load, and never a broken number", () => {
  for (const kind of ["barbell", "dumbbell", "stack", "belt"]) for (const w of [0, -20, 15, 61, 100000]) {
    const s = stageSvg(loadOf(w, { kind }), 'a"<b>');
    assert.ok(s.startsWith("<svg"), kind); assert.ok(!/NaN|undefined|Infinity/.test(s), kind + w); assert.ok(!s.includes("<b>"));
  }
});
test("the week bar shows done plates and outlines up to the target, capped", () => {
  const s = weekBar({ done: 2, target: 3, label: "x" });
  assert.equal(count(s, /class="wp on/g), 4); assert.equal(count(s, /class="wp off/g), 2);
  assert.ok(count(weekBar({ done: 40, target: 3, label: "x" }), /class="wp on/g) <= 14);
  assert.ok(!weekBar({ done: 0, target: 0, label: "x" }).includes("NaN"));
});
test("the body map has a place for every muscle group and shades it by level", () => {
  const s = bodyMap(Object.fromEntries(MUSCLES.map(m => [m, 3])), "x");
  for (const m of MUSCLES) assert.ok(s.includes(`data-m="${m.replace(/&/g, "&amp;")}"`), m);
  assert.ok(!bodyMap({}, "x").includes("l3"));
});
