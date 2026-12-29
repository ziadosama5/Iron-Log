// The figures on the finished-workout screen. Pure, unit-tested in tests/recap.test.js.
import { countedSets, volumeSets } from "./progression.js";
import { loadKg, isHold } from "./bodyweight.js";
import { muscleOf } from "./exercise-library.js";
import { stageKind, barFor } from "./plates.js";

// Rough everyday weights, lightest first (shown with "about").
export const COMPARE = [
  { id: "cement", name: "Bag of cement", kg: 50 }, { id: "motorbike", name: "Motorbike", kg: 200 }, { id: "camel", name: "Camel", kg: 500 },
  { id: "car", name: "Family car", kg: 1300 }, { id: "elephant", name: "Elephant", kg: 5000 }, { id: "bus", name: "City bus", kg: 12000 }
];

// The heaviest thing the total could lift at least once, and how many of them.
export function likeWhat(kg) {
  const c = [...COMPARE].reverse().find(x => kg >= x.kg);
  return c ? { id: c.id, name: c.name, n: Math.round(kg / c.kg * 10) / 10 } : null;
}

// Counting rules are the app's own: warm-ups never count, bodyweight sets add only their extra load.
export function recapOf(workout, { prs = [], xp = 0, minutes = null } = {}) {
  const entries = (workout && workout.entries) || [], muscles = {};
  let kg = 0, sets = 0, reps = 0, held = 0, top = null;   // reps and held (seconds) = bodyweight sets only   // top = the heaviest barbell set, drawn on the share picture
  for (const e of entries) {
    const n = countedSets(e.sets).length, m = muscleOf(e.ex);
    sets += n; kg += volumeSets(e.sets).reduce((a, s) => a + loadKg(s) * (Number(s.r) || 0), 0);
    if (e.bw) for (const s of countedSets(e.sets)) { if (isHold(e.ex)) held += Number(s.r) || 0; else reps += Number(s.r) || 0; }
    if (stageKind(e.ex, { bw: !!e.bw }) === "barbell") for (const s of countedSets(e.sets)) if (s.w > (top ? top.weight : 0)) top = { weight: s.w, bar: barFor(e.ex) };
    if (m && n) muscles[m] = (muscles[m] || 0) + n;
  }
  return { kg: Math.round(kg * 10) / 10, sets, reps, held, minutes, prs, xp, muscles, top };
}

// The one big figure: kg moved, or reps (then seconds held) when nothing but the body was lifted.
export const headline = r => (r.kg > 0 || !(r.reps || r.held) ? { n: r.kg, unit: "kg moved" } : r.reps ? { n: r.reps, unit: "reps with your own body" } : { n: r.held, unit: "seconds held" });

export const muscleLevel = sets => (sets >= 10 ? 3 : sets >= 5 ? 2 : sets > 0 ? 1 : 0);
