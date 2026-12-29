import { test } from "node:test";
import assert from "node:assert/strict";
import { stageKind, loadOf, barFor, PLATES, MAX_PLATES, RACK, cleanRack, useRack } from "../public/plates.js";
import { ALL_EX } from "../public/exercise-library.js";

const bb = w => loadOf(w, { kind: "barbell", plates: PLATES });
test("my bar and plates: no 25s until I say so, junk falls back, the choice drives every load", () => {
  assert.deepEqual(RACK, { bar: 20, plates: [20, 15, 10, 5, 2.5, 1.25] }); assert.deepEqual(loadOf(100).plates, [20, 20]);
  for (const v of [undefined, null, 3, {}, { bar: 7, plates: [] }, { plates: "x" }, { plates: [99] }]) assert.deepEqual(cleanRack(v), RACK);
  try { useRack({ bar: 15, plates: [10, 25, 5] }); assert.deepEqual(loadOf(95).plates, [25, 10, 5]); assert.equal(barFor("Bench Press"), 15); assert.equal(barFor("EZ-Bar Curl"), 10); assert.equal(loadOf(17.5).rest, 2.5); }
  finally { useRack(); }
  assert.equal(barFor("Bench Press"), 20);
});
test("a barbell load is the bar plus the same plates on each side, heaviest first", () => {
  assert.deepEqual(bb(62.5).plates, [20, 1.25]);
  assert.deepEqual(bb(100).plates, [25, 15]);
  assert.deepEqual(bb(20), { kind: "barbell", weight: 20, bar: 20, plates: [], rest: 0, under: false });
});
test("a load plates cannot make says what is left over", () => {
  assert.deepEqual([bb(61).plates, bb(61).rest], [[20], 1]);
  assert.equal(bb(62.5).rest, 0);
  assert.deepEqual([bb(61.25).plates, bb(61.25).rest], [[20], 1.25]); assert.equal(bb(21.25).rest, 1.25);
  for (let w = 20; w < 200; w += 0.01) { const l = bb(w); assert.ok(l.rest >= 0, "never a negative rest: " + w); assert.ok(Math.abs(20 + 2 * l.plates.reduce((a, b) => a + b, 0) + l.rest - l.weight) < 0.006, "adds up: " + w); }
});
test("lighter than the bar, zero, negative and junk never crash", () => {
  assert.equal(bb(15).under, true);
  for (const v of [0, -20, NaN, null, undefined, "", "abc"]) { const l = bb(v); assert.deepEqual(l.plates, []); assert.ok(Number.isFinite(l.weight)); }
  assert.equal(bb("62,5").weight, 62.5);
});
test("a huge load is drawn with a bounded number of plates", () => {
  assert.ok(bb(100000).plates.length <= MAX_PLATES);
  assert.ok(bb(100000).rest > 0);
});
test("a belt carries extra kg as plates (one stack, no bar); assistance has none", () => {
  assert.deepEqual(loadOf(12.5, { kind: "belt" }).plates, [10, 2.5]);
  const a = loadOf(-20, { kind: "belt" }); assert.deepEqual([a.plates, a.weight], [[], -20]);
});
test("the stage follows the equipment", () => {
  assert.equal(stageKind("Bench Press"), "barbell");
  assert.equal(stageKind("Lateral Raise"), "dumbbell");
  assert.equal(stageKind("Lat Pulldown"), "stack");
  assert.equal(stageKind("Pull-up", { bw: true }), "belt");
  assert.equal(stageKind("My own lift"), "dumbbell");
  assert.equal(stageKind("Landmine Lateral Raise"), "dumbbell", "loaded at one end: not an each-side bar");
  for (const n of ALL_EX) assert.ok(["barbell", "dumbbell", "stack", "belt"].includes(stageKind(n)), n);
});
test("the bar weight follows the exercise and plates run heavy to light", () => {
  assert.equal(barFor("Bench Press"), 20);
  assert.equal(barFor("EZ-Bar Curl"), 10);
  assert.deepEqual([...PLATES].sort((a, b) => b - a), PLATES);
});
