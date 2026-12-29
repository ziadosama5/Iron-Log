import { test } from "node:test";
import assert from "node:assert/strict";
import { recapOf, headline, likeWhat, muscleLevel, COMPARE } from "../public/recap.js";

const w = { date: "2026-12-29", entries: [
  { ex: "Bench Press", sets: [{ w: 40, r: 10, k: "w" }, { w: 60, r: 10 }, { w: 50, r: 10, k: "d" }] },
  { ex: "Pull-up", bw: true, sets: [{ w: 0, r: 8 }, { w: 10, r: 5 }, { w: -20, r: 8 }] },
  { ex: "Plank", bw: true, sets: [{ w: 0, r: 60 }] }, { ex: "Squat", sets: [] }] };
test("kg moved leaves warm-ups out and counts only extra load on bodyweight lifts", () => {
  const r = recapOf(w, { prs: ["Bench Press"], xp: 70, minutes: 42 });
  assert.equal(r.kg, 60 * 10 + 50 * 10 + 50);
  assert.equal(r.sets, 6); assert.equal(r.minutes, 42); assert.equal(r.xp, 70); assert.deepEqual(r.prs, ["Bench Press"]);
  assert.deepEqual(r.muscles.Chest, 2); assert.equal(r.muscles.Back, 3); assert.equal(r.muscles.Quads || 0, 0);
});
test("the share picture's bar is the heaviest barbell set with its own bar, or none", () => {
  assert.deepEqual(recapOf(w).top, { weight: 60, bar: 20 });
  assert.deepEqual(recapOf({ entries: [{ ex: "EZ-Bar Curl", sets: [{ w: 30, r: 8 }] }] }).top, { weight: 30, bar: 10 });
  assert.equal(recapOf({ entries: [{ ex: "Hammer Curl", sets: [{ w: 20, r: 8 }] }, { ex: "Bench Press", sets: [] }] }).top, null);
});
test("a bodyweight workout is counted in reps or seconds, never as 0 kg", () => {
  const r = recapOf(w); assert.deepEqual([r.reps, r.held], [21, 60]); assert.equal(headline(r).unit, "kg moved");
  const e = (ex, reps) => ({ ex, bw: true, sets: [{ w: 0, r: reps }, { w: 0, r: reps, k: "w" }] });
  assert.deepEqual(headline(recapOf({ entries: [e("Push-up", 12), e("Plank", 60)] })), { n: 12, unit: "reps with your own body" });
  assert.deepEqual(headline(recapOf({ entries: [e("Plank", 60)] })), { n: 60, unit: "seconds held" });
  assert.deepEqual(headline(recapOf({ entries: [] })), { n: 0, unit: "kg moved" });
});
test("an empty workout gives zeros", () => { const r = recapOf({ entries: [] }); assert.deepEqual([r.kg, r.sets, r.minutes, r.xp], [0, 0, null, 0]); assert.deepEqual(r.muscles, {}); });
test("the comparison is the heaviest thing moved at least once, none for a light day", () => {
  assert.equal(likeWhat(10), null); assert.equal(likeWhat(NaN), null);
  for (const c of COMPARE) { const l = likeWhat(c.kg); assert.equal(l.id, c.id); assert.equal(l.n, 1); }
  const l = likeWhat(COMPARE[0].kg * 2.04); assert.ok(l.n >= 1);
});
test("muscle levels", () => assert.deepEqual([0, 1, 4, 5, 9, 10, 30].map(muscleLevel), [0, 1, 1, 2, 2, 3, 3]));
