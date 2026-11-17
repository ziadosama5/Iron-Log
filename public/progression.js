// Set types, targets and "what to try today". Pure: no DOM, no Firebase; unit-tested in tests/progression.test.js.
//
// A set is {w, r, t?, k?}. k = "w" warm-up, "d" drop set, absent = normal.
//   normal  : counts everywhere
//   warm-up : not in PRs, best sets, volume, sets per muscle, progression, "last time" or prefill
//   drop set: counts as volume and sets per muscle, but not for PRs, best sets, progression, "last time" or prefill
import { muscleOf } from "./exercise-library.js";
import { bwDefault, isHold } from "./bodyweight.js";

export const SET_TYPES = ["normal", "warmup", "drop"];
export const setType = s => (s && s.k === "w" ? "warmup" : s && s.k === "d" ? "drop" : "normal");
export const kOf = type => (type === "warmup" ? "w" : type === "drop" ? "d" : undefined);

export const isWorking = s => setType(s) === "normal";
export const countsForVolume = s => setType(s) !== "warmup";
export const countsAsSet = s => setType(s) !== "warmup";
const only = (sets, keep) => (Array.isArray(sets) ? sets.filter(keep) : []);
export const workingSets = sets => only(sets, isWorking);
export const volumeSets = sets => only(sets, countsForVolume);
export const countedSets = sets => only(sets, countsAsSet);

// ---- targets: {sets, min, max} per exercise ----
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export function validTarget(t) {
  return !!t && typeof t === "object" && !Array.isArray(t) && int(t.sets, 1, 10) && int(t.min, 1, 600) && int(t.max, 1, 600) && t.min <= t.max;   // up to 600 for holds (seconds); the editor limits reps to 50
}
// The valid entries of a saved targets object, as plain {sets, min, max}. Keys are exercise names (up to 80 characters).
export function cleanTargets(obj) {
  const out = {};
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (k === "__proto__" || !k || k.length > 80 || !validTarget(v)) continue;
    out[k] = { sets: v.sets, min: v.min, max: v.max };
    if (Object.keys(out).length >= 300) break;   // a settings document must stay small
  }
  return out;
}

// Same groups the rest timer uses for its 3:00 default (workout-tools.js defaultRest); a test pins the agreement.
const BIG = /squat|deadlift|\brdl\b|bench press|overhead press|military press|leg press/i;
const SPLIT_OR_DIP = /split squat|\bdips?\b/i;
const PULL_OR_DIP = /pull-up|chin-up|\bdips?\b/i;
const ISOLATION_NAME = /raise|fly|flye|curl|extension|pushdown|kickback|shrug|crunch/i;
const ISOLATION_MUSCLE = ["Biceps", "Triceps", "Calves", "Core"];
export function defaultTarget(exName) {
  const name = String(exName ?? "");
  if (isHold(name)) return { sets: 3, min: 30, max: 60 };   // seconds
  if (bwDefault(name)) return PULL_OR_DIP.test(name) ? { sets: 3, min: 6, max: 10 } : { sets: 3, min: 8, max: 12 };
  if (SPLIT_OR_DIP.test(name)) return { sets: 3, min: 8, max: 12 };   // in the rest timer's 2:30 group, not the heavy 3:00 one
  if (BIG.test(name) && !/calf/i.test(name)) return { sets: 3, min: 5, max: 8 };
  if (ISOLATION_MUSCLE.includes(muscleOf(name)) || ISOLATION_NAME.test(name)) return { sets: 3, min: 10, max: 15 };
  return { sets: 3, min: 8, max: 12 };
}
export function targetFor(settings, exName) {
  const all = settings && settings.targets;
  const saved = all && typeof all === "object" && Object.hasOwn(all, exName) ? all[exName] : null;
  return validTarget(saved) ? saved : defaultTarget(exName);
}

// Smallest sensible jump: 5 kg for the big lower-body and barbell back lifts, 2.5 kg for everything else.
const BIG_STEP = /squat|deadlift|leg press|hip thrust|rack pull|good morning|(barbell|t-bar|smith machine) row/i;
const SMALL_STEP = /dumbbell|goblet|single-leg|one-arm/i;
export function stepFor(exName) {
  const name = String(exName ?? "");
  return BIG_STEP.test(name) && !SMALL_STEP.test(name) ? 5 : 2.5;
}

// Double progression on the previous session of an exercise (its sets), working sets only, judged at the WORKING weight:
// the heaviest weight at which at least one working set reached target.min (a single heavy set that fell short does not
// count; 60x6, 55x15 x3 is judged at 55). If no set reached the minimum at any weight, it is the heaviest weight.
//   every target set at that weight reached the top of the range -> add weight and start at the bottom of the range;
//   best rep count below the range (nothing reached the minimum)  -> same weight, build up to the bottom of the range;
//   otherwise                                                      -> same weight, one more rep than the weakest set there.
// null when there is nothing to judge (no working sets, or a weighted lift with no weight).
// Bodyweight (bw): the "weight" is the extra load, which may be 0 or negative (assisted: adding means less assistance), and the
// results carry bw:true. Holds (hold, reps are seconds) never get more weight, only hold advice, and carry unit:"s".
const round2 = x => Math.round(x * 100) / 100;
function workingWeight(ws, target) {
  const reached = ws.filter(s => s.r >= target.min);
  return Math.max(...(reached.length ? reached : ws).map(s => s.w));
}
export function suggestNext({ last, target, step, bw = false, hold = false }) {
  const ws = workingSets(last);
  if (!ws.length || !validTarget(target)) return null;
  const top = workingWeight(ws, target);
  if (!bw && !(top > 0)) return null;
  const atTop = ws.filter(s => s.w === top), tag = bw ? { bw: true, ...(hold ? { unit: "s" } : {}) } : {};
  if (!hold && atTop.length >= target.sets && atTop.every(s => s.r >= target.max)) return { kind: "increase", w: round2(top + (step || 2.5)), r: target.min, ...tag };
  if (Math.max(...atTop.map(s => s.r)) < target.min) return { kind: "hold", w: top, r: target.min, low: true, ...tag };
  return { kind: "hold", w: top, r: Math.min(target.max, Math.min(...atTop.map(s => s.r)) + 1), ...tag };
}

// How many working sets of the target are still to do ("planned rows" on the workout card). A deload week passes its own
// set count. Warm-ups and drop sets are not working sets, so they never use up a planned row. 0 for an invalid target.
export function plannedRows(target, sets, deloadSets) {
  if (!validTarget(target)) return 0;
  const planned = Number.isInteger(deloadSets) && deloadSets > 0 ? deloadSets : target.sets;
  return Math.max(0, planned - workingSets(sets).length);
}

// Why suggestNext said what it said, as a code plus numbers (the page words it): "top" = every target set reached the top of
// the range (n sets, r reps); "more" = same weight, one more rep (r = the weakest set at the top weight); "low" = below the
// range (min); "hold-sec" = a hold, aim for longer (r seconds); "bw-top" = a bodyweight lift at the top of its range; "deload".
// null when there is no advice. suggestNext itself is not changed.
export function whyFor({ last, target, sug, bw = false, hold = false, deload = false }) {
  if (!sug) return null;
  if (deload) return { code: "deload" };
  const ws = workingSets(last);
  if (!ws.length || !validTarget(target)) return null;
  const top = workingWeight(ws, target), atTop = ws.filter(s => s.w === top), weakest = Math.min(...atTop.map(s => s.r));
  if (hold) return { code: "hold-sec", r: weakest };
  if (sug.kind === "increase") return bw ? { code: "bw-top" } : { code: "top", n: atTop.length, r: target.max };
  if (sug.low) return { code: "low", min: target.min };
  return { code: "more", r: weakest };
}

// An exercise's past sessions as {date, sets} with working sets only (warm-ups and drop sets are not "last time"),
// oldest first; workouts must already be sorted by date. `same(a, b)` says whether two exercise names are the same one.
export function exerciseSessions(workouts, exName, same) {
  return (workouts || []).map(w => {
    const e = (w.entries || []).find(x => same(x.ex, exName));
    const sets = e ? workingSets(e.sets) : [];
    return sets.length ? { date: w.date, sets, ...(typeof e.bw === "boolean" ? { bw: e.bw } : {}), ...(w.deload === true ? { deload: true } : {}) } : null;
  }).filter(Boolean);
}

// Exercises with at least one working set, in the order first logged (what the Lifts picker may offer).
export function liftNames(workouts) {
  const names = new Set();
  (workouts || []).forEach(w => (w.entries || []).forEach(e => { if (workingSets(e.sets).length) names.add(e.ex); }));
  return [...names];
}

// Target edits that are not saved yet ({exercise: target, or null = back to the default}) laid over the stored targets,
// so a data refresh arriving before the delayed save cannot undo them. The input is not changed.
export function applyPendingTargets(targets, pending) {
  const out = { ...(targets || {}) };
  for (const [ex, v] of Object.entries(pending || {})) { if (v === null) delete out[ex]; else out[ex] = v; }
  return out;
}
