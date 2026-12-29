// What a logged weight looks like on the equipment: which plates go on the bar. Pure, unit-tested in tests/plates.test.js.
// A loading guide only: the app does not know the bar in the person's gym, so the bar's weight is always shown with the plates.
import { equipmentOf } from "./exercise-library.js";

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export const MAX_PLATES = 9;   // per side; more would not fit the drawing
const BARS = ["barbell", "olympic-barbell", "ez-bar", "trap-bar", "smith"];
const FREE = ["dumbbell", "kettlebell", "weight-plate", "medicine-ball", "resistance-band"];

// The drawing for an exercise. An exercise the library does not know gets the plain one that promises nothing about plates.
export function stageKind(name, { bw = false } = {}) {
  if (bw) return "belt";
  if (/landmine/i.test(name)) return "dumbbell";   // a bar loaded at one end only: "each side" would be wrong
  const eq = equipmentOf(name) || [];
  if (eq.some(id => BARS.includes(id))) return "barbell";
  if (!eq.length || eq.some(id => FREE.includes(id))) return "dumbbell";
  return eq.some(id => id === "cable" || /machine|press|pec-deck|pulldown|row|squat|leg-|hip-|kickback/.test(id)) ? "stack" : "dumbbell";
}

export function barFor(name) { return (equipmentOf(name) || []).includes("ez-bar") ? 10 : 20; }

const num = v => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const r2 = n => Math.round(n * 100) / 100, r4 = n => Math.round(n * 1e4) / 1e4;   // half of 41.25 needs more than two decimals

// plates = one side of a barbell (or everything on a belt), heaviest first; rest = kg of the total they cannot make; under = lighter than the bar.
export function loadOf(weight, { kind = "barbell", bar = 20 } = {}) {
  const w = r2(num(weight)), out = { kind, weight: w, bar: kind === "barbell" ? bar : 0, plates: [], rest: 0, under: false };
  if (kind !== "barbell" && kind !== "belt") return out;
  const sides = kind === "barbell" ? 2 : 1;
  let left = r4((w - out.bar) / sides);
  if (left < 0) { out.under = kind === "barbell"; return out; }
  for (const p of PLATES) while (left >= p && out.plates.length < MAX_PLATES) { out.plates.push(p); left = r4(left - p); }
  out.rest = r2(left * sides);
  return out;
}
