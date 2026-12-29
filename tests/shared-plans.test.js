import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, planDocId, cleanSharedDays, planSend, planUsed, planDrop, groupPlans, importDays, misfits, planFor, nextSwap } from "../public/shared-plans.js";
import { GYM_PRESETS, gymFilter, muscleOf } from "../public/exercise-library.js";
const D = (o = {}) => ({ name: "Push", focus: ["Chest"], exercises: ["Bench Press", "Lateral Raise"], weekdays: [6], ...o });

test("a plan is one document per direction between two people", () => {
  assert.equal(planDocId("a", "b"), "a_b"); assert.equal(planDocId("b", "a"), "b_a"); assert.throws(() => planDocId("a", "a")); assert.throws(() => planDocId("", "a"));
  const op = planSend({ me: "a", other: "b", title: " My  plan ", note: "Go\nslow", days: [{ id: "x", ...D() }], now: 5 }).ops[0];
  assert.deepEqual(op, { op: "set", path: ["plans", "a_b"], data: { from: "a", to: "b", title: "My plan", note: "Go slow", days: JSON.stringify([D()]), status: "sent", updated: 5 } });
  assert.throws(() => planSend({ me: "a", other: "b", days: [], now: 5 }));
  assert.deepEqual(planUsed({ from: "a", me: "b", now: 6 }).ops, [{ op: "update", path: ["plans", "a_b"], data: { status: "used", updated: 6 } }]);
  assert.deepEqual(planDrop({ from: "a", to: "b" }).ops, [{ op: "delete", path: ["plans", "a_b"] }]);
});
test("a received plan is rebuilt: junk, extra fields, doubles and oversize parts are dropped", () => {
  for (const v of [null, undefined, "x", 5, {}, [null, 3, [], "a"]]) assert.deepEqual(cleanSharedDays(v), []);
  assert.deepEqual(cleanSharedDays(JSON.stringify([D()])), [D()]); for (const s of ["", "{", "null", '"x"', "7"]) assert.deepEqual(cleanSharedDays(s), []);
  const big = planSend({ me: "a", other: "b", days: Array(7).fill(0).map((_, k) => ({ name: "n".repeat(40), focus: ["Chest", "Back", "Quads", "Core", "Hamstrings & Glutes"], exercises: Array.from({ length: 20 }, (_, i) => (i + "e".repeat(80)).slice(0, 80)), weekdays: [k] })), now: 1 }).ops[0].data;
  assert.ok(big.days.length <= 16000, "the biggest plan passes the rules: " + big.days.length);
  const [d] = cleanSharedDays([{ id: "evil", name: 7, focus: ["Chest", "Wings", 3], exercises: ["Bench Press", "bench press", "", null, {}, "x".repeat(500), "a\u202eb"], weekdays: [6, 6, 9, "1", 1.5], extra: 1 }]);
  assert.deepEqual(Object.keys(d), ["name", "focus", "exercises", "weekdays"]);
  assert.deepEqual([d.name, d.focus, d.weekdays], ["Day", ["Chest"], [6]]); assert.deepEqual(d.exercises, ["Bench Press", "x".repeat(LIMITS.exercise), "a b"]);
  assert.equal(cleanSharedDays(Array(30).fill(D())).length, LIMITS.days);
  assert.equal(cleanSharedDays([D({ exercises: Array.from({ length: 90 }, (_, i) => "Ex " + i) })])[0].exercises.length, LIMITS.exercises);
  assert.deepEqual(cleanSharedDays([D(), D()]).map(x => x.weekdays), [[6], []], "a weekday belongs to one day");
  assert.deepEqual(cleanSharedDays([D({ exercises: [] })]), []);
});
test("only plans with current friends are listed, newest first", () => {
  const doc = (from, to, updated, o = {}) => ({ from, to, title: "T", note: "", days: [D()], status: "sent", updated, ...o });
  const g = groupPlans([doc("f1", "me", 1), doc("f2", "me", 9, { status: "used" }), doc("x", "me", 5), doc("me", "f1", 2), doc("f1", "f2", 3), doc("f1", "me", 4, { days: "bad" }), null], "me", [{ uid: "f1" }, { uid: "f2" }]);
  assert.deepEqual(g.incoming.map(p => [p.uid, p.used]), [["f2", true], ["f1", false]]); assert.deepEqual(g.sent.map(p => p.uid), ["f1"]);
});
test("importing gives new ids; adding keeps my days and my weekdays", () => {
  let n = 0; const id = () => "n" + ++n, mine = [{ id: "m", ...D({ name: "Mine" }) }];
  assert.deepEqual(importDays(mine, [D()], "replace", id), [{ id: "n1", ...D() }]);
  const both = importDays(mine, [D(), D({ name: "Pull", weekdays: [2] })], "add", id);
  assert.deepEqual(both.map(d => [d.name, d.weekdays]), [["Mine", [6]], ["Push", []], ["Pull", [2]]]); assert.equal(both[0], mine[0]);
  assert.equal(importDays(undefined, [D()], "add", id).length, 1);
});
test("misfits name what my gym or my injuries rule out; my own typed exercises never", () => {
  assert.deepEqual(misfits([D({ exercises: ["Bench Press", "Push-up", "Zz own"] })], { gym: [] }), { gym: ["Bench Press"], avoid: [] });
  assert.deepEqual(misfits([D()], {}), { gym: [], avoid: [] });
  assert.deepEqual(misfits([D()], { avoid: { exercises: ["Bench Press"] } }).avoid, ["Bench Press"]);
});
test("a plan made for a friend fits their equipment, and Swap walks through every alternative", () => {
  for (const p of GYM_PRESETS) for (const daysPerWeek of [2, 3, 4, 5, 6]) { const days = planFor({ goal: "muscle", daysPerWeek, experience: "beginner", gym: p.equipment }); assert.ok(days.length); assert.deepEqual(misfits(days, { gym: p.equipment }).gym, []); }
  const day = D(), seen = new Set(); let cur = "Bench Press";
  for (let i = 0; i < 60; i++) { cur = nextSwap({ ...day, exercises: [cur, "Lateral Raise"] }, 0); assert.equal(muscleOf(cur), "Chest"); seen.add(cur); }
  assert.ok(seen.size > 5);
  const home = nextSwap(day, 0, []); assert.deepEqual(gymFilter([home], []), [home]);
  assert.equal(nextSwap(D({ exercises: ["Zz own"] }), 0), null); assert.equal(nextSwap(day, 9), null);
});
