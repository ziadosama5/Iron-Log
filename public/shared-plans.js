// Plans between friends: plans/{from_to} (see firestore.rules). Pure (no DOM, no Firebase), unit-tested in tests/shared-plans.test.js.
// What arrives was written by someone else's phone, so cleanSharedDays rebuilds it before anything is shown or saved.
import { CURATED_LIB, MUSCLES, muscleOf, gymFilter } from "./exercise-library.js";
import { avoidFilter } from "./injuries.js";
import { buildPlan } from "./plan-tools.js";

export const LIMITS = { days: 7, exercises: 20, name: 40, exercise: 80, title: 40, note: 200 };
const text = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim() : "");

export function planDocId(from, to) {
  if (!from || !to || from === to) throw new Error("a plan needs two different people");
  return from + "_" + to;
}
const path = (from, to) => ["plans", planDocId(from, to)];

// Days in the app's own shape, without ids. Bad parts are dropped, never thrown on.
// The stored document holds them as one JSON text (see firestore.rules).
export function cleanSharedDays(days) {
  const taken = new Set();
  if (typeof days === "string") { try { days = JSON.parse(days); } catch (e) { return []; } }
  return (Array.isArray(days) ? days : []).filter(d => d && typeof d === "object" && !Array.isArray(d)).slice(0, LIMITS.days).map(d => {
    const seen = new Set(), list = a => (Array.isArray(a) ? a : []);
    return {
      name: text(d.name, LIMITS.name) || "Day",
      focus: MUSCLES.filter(m => list(d.focus).includes(m)),
      exercises: list(d.exercises).map(n => text(n, LIMITS.exercise)).filter(n => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).slice(0, LIMITS.exercises),
      weekdays: [...new Set(list(d.weekdays))].filter(n => Number.isInteger(n) && n >= 0 && n <= 6 && !taken.has(n) && taken.add(n))
    };
  }).filter(d => d.exercises.length);
}

export function planSend({ me, other, title, note, days, now }) {
  const clean = cleanSharedDays(days);
  if (!clean.length) throw new Error("a plan needs at least one exercise");
  return { ops: [{ op: "set", path: path(me, other), data: { from: me, to: other, title: text(title, LIMITS.title) || "Training plan", note: text(note, LIMITS.note), days: JSON.stringify(clean), status: "sent", updated: now } }] };
}
export const planUsed = ({ from, me, now }) => ({ ops: [{ op: "update", path: path(from, me), data: { status: "used", updated: now } }] });
export const planDrop = ({ from, to }) => ({ ops: [{ op: "delete", path: path(from, to) }] });

// Only plans between me and people who are my friends now; the newest first.
export function groupPlans(docs, me, friends) {
  const ok = new Set((friends || []).map(f => f.uid)), out = { incoming: [], sent: [] };
  for (const d of docs || []) {
    if (!d || typeof d !== "object") continue;
    const mine = d.from === me, other = mine ? d.to : d.from;
    if (!(mine || d.to === me) || !ok.has(other)) continue;
    const days = cleanSharedDays(d.days); if (!days.length) continue;
    (mine ? out.sent : out.incoming).push({ uid: other, title: text(d.title, LIMITS.title) || "Training plan", note: text(d.note, LIMITS.note), days, used: d.status === "used", updated: Number(d.updated) || 0 });
  }
  for (const k of ["incoming", "sent"]) out[k].sort((a, b) => b.updated - a.updated);
  return out;
}

// mode "replace" = only the new days; "add" = after mine, and a weekday I already use stays mine.
export function importDays(mine, shared, mode, newId) {
  const days = cleanSharedDays(shared).map(d => ({ id: newId(), ...d }));
  if (mode !== "add") return days;
  const used = new Set((mine || []).flatMap(d => d.weekdays || []));
  return [...(mine || []), ...days.map(d => ({ ...d, weekdays: d.weekdays.filter(w => !used.has(w)) }))];
}

// Exercises of a plan that need equipment my gym does not have, or that load something I avoid.
export function misfits(days, { gym, avoid } = {}) {
  const names = [...new Set((days || []).flatMap(d => d.exercises))];
  const inGym = Array.isArray(gym) ? gymFilter(names, gym) : names, safe = avoidFilter(names, avoid);
  return { gym: names.filter(n => !inGym.includes(n)), avoid: names.filter(n => !safe.includes(n)) };
}

export const planFor = ({ goal, daysPerWeek, experience, gym }) => cleanSharedDays(buildPlan({ goal, daysPerWeek, experience, gym }).days);

// The next exercise for the same muscle that is not in the day yet (popular ones first, then round again); null when there is none.
export function nextSwap(day, k, gym) {
  const cur = day.exercises[k], m = cur && muscleOf(cur); if (!m) return null;
  const pool = Array.isArray(gym) ? gymFilter(CURATED_LIB[m], gym) : CURATED_LIB[m], at = pool.indexOf(cur), has = new Set(day.exercises.map(n => n.toLowerCase()));
  for (let i = 1; i <= pool.length; i++) { const n = pool[(at + i) % pool.length]; if (!has.has(n.toLowerCase())) return n; }
  return null;
}
