// The drawings of V2: the loaded barbell and its relatives, the week bar and the body map. Pure: numbers in, SVG strings out.
// Colours follow competition plates, so a colour always means a weight. Unit-tested in tests/forge-art.test.js.
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const f = n => Math.round(n * 10) / 10;

export const PLATE_LOOK = {
  25: { fill: "#d6322d", edge: "#8f1b18", ink: "#fff", w: 21, h: 124 }, 20: { fill: "#2563c9", edge: "#153f86", ink: "#fff", w: 19, h: 124 },
  15: { fill: "#f2bd1d", edge: "#a87d05", ink: "#1a1500", w: 17, h: 112 }, 10: { fill: "#2d9a53", edge: "#17602f", ink: "#fff", w: 15, h: 96 },
  5: { fill: "#eceef0", edge: "#9aa0a6", ink: "#15171a", w: 12, h: 74 }, 2.5: { fill: "#3a3e44", edge: "#121417", ink: "#fff", w: 10, h: 58 },
  1.25: { fill: "#aab1b8", edge: "#6d747b", ink: "#15171a", w: 8, h: 46 }
};
export const STAGE_W = 360, STAGE_H = 150;
const CX = STAGE_W / 2, CY = 75, INNER = 78;   // INNER = from the middle to the inside of the first plate

const svg = (cls, w, h, label, body, y = 0) => `<svg class="${cls}" viewBox="0 ${y} ${w} ${h}" role="img" aria-label="${esc(label)}">${body}</svg>`;

// One plate seen from the side. Plates sit outward from the collar; `x` is its inner edge measured from the middle.
export function platePart(kg, side, i, x) {
  const p = PLATE_LOOK[kg], left = side === "l" ? CX - x - p.w : CX + x, y = CY - p.h / 2, mid = left + p.w / 2;
  return `<g class="fp p${String(kg).replace(".", "_")}" data-side="${side}" data-kg="${kg}" data-i="${i}"><rect x="${f(left)}" y="${f(y)}" width="${p.w}" height="${p.h}" rx="4" fill="${p.fill}" stroke="${p.edge}" stroke-width="1.5"/><rect x="${f(left + 2.5)}" y="${f(y + 5)}" width="2.5" height="${p.h - 10}" rx="1.2" fill="#fff" opacity=".28"/>${kg >= 10 ? `<text x="${f(mid + 1)}" y="${CY}" transform="rotate(-90 ${f(mid + 1)} ${CY})" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" fill="${p.ink}">${kg}</text>` : ""}</g>`;
}
// Where each plate of one side starts, from the middle outwards. Long stacks are squeezed so the ends stay on the drawing.
export function plateXs(plates) { let x = INNER; return plates.map(kg => { const at = x; x += PLATE_LOOK[kg].w + 1.5; return at; }); }
const outer = plates => (plates.length ? plateXs(plates)[plates.length - 1] + PLATE_LOOK[plates[plates.length - 1]].w : INNER);

function barbell(load) {
  const xs = plateXs(load.plates), reach = outer(load.plates), scale = Math.min(1, 172 / (reach + 14)), end = Math.max(150, reach + 12);
  const half = side => { const s = side === "l" ? -1 : 1, rect = (a, b, h, fill, rx = 2) => `<rect x="${f(Math.min(CX + s * a, CX + s * b))}" y="${CY - h / 2}" width="${f(b - a)}" height="${h}" rx="${rx}" fill="${fill}"/>`;
    return `<g class="fhalf" data-side="${side}">${rect(INNER - 8, end, 11, "url(#fsteel)", 4)}${load.plates.map((kg, i) => platePart(kg, side, i, xs[i])).join("")}<g class="fclip">${rect(reach + 1.5, reach + 8, 20, "var(--clip)")}</g>${rect(INNER - 8, INNER - 2, 26, "url(#fsteel)", 3)}</g>`; };
  return `<g transform="translate(${CX} ${CY}) scale(${f(scale * 100) / 100}) translate(${-CX} ${-CY})"><path class="fshaft" d="M${CX - INNER + 4} ${CY}Q${CX} ${CY} ${CX + INNER - 4} ${CY}" fill="none" stroke="url(#fsteel)" stroke-width="7"/><path class="fknurl" d="M${CX - 58} ${CY}h34M${CX + 24} ${CY}h34" stroke="var(--knurl)" stroke-width="6" stroke-dasharray="1.4 1.8"/>${half("l")}${half("r")}</g>`;
}
// Heads grow with the weight, up to 60 kg.
function dumbbell(load) {
  const g = Math.min(1, Math.max(0, load.weight) / 60), h = 52 + 58 * g, w = 30 + 20 * g, label = load.weight > 0 ? esc(load.weight) : "";
  const head = s => { const x = s < 0 ? CX - 40 - w : CX + 40, y = CY - h / 2, c = 9;
    return `<path d="M${f(x + c)} ${f(y)}h${f(w - 2 * c)}l${c} ${c}v${f(h - 2 * c)}l${-c} ${c}h${f(-(w - 2 * c))}l${-c} ${-c}v${f(-(h - 2 * c))}z" fill="var(--rubber)" stroke="var(--rubber-edge)" stroke-width="2"/><text x="${f(x + w / 2)}" y="${CY}" text-anchor="middle" dominant-baseline="central" font-size="${label.length > 3 ? 13 : 19}" font-weight="800" fill="#fff">${label}</text>`; };
  return `<rect x="${CX - 42}" y="${CY - 8}" width="84" height="16" rx="6" fill="url(#fsteel)"/><path d="M${CX - 30} ${CY}h60" stroke="var(--knurl)" stroke-width="13" stroke-dasharray="1.4 2.2"/><g class="fhalf" data-side="l">${head(-1)}</g><g class="fhalf" data-side="r">${head(1)}</g>`;
}
// Twelve slabs with the pin at the chosen weight; a slab stands for 5 kg, or more when the weight needs it. Slabs above the pin move.
export const SLABS = 12;
export function pinAt(weight) { const per = Math.max(5, Math.ceil(Math.max(0, weight) / SLABS / 5) * 5); return { per, n: Math.min(SLABS, Math.max(0, Math.round(Math.max(0, weight) / per))) }; }
function stack(load) {
  const { n } = pinAt(load.weight), top = 18, sh = 9, x = CX - 62;
  const slab = i => `<rect class="slab${i < n ? " on" : ""}" x="${x}" y="${f(top + i * (sh + 1.2))}" width="124" height="${sh}" rx="2"/>`;
  const all = Array.from({ length: SLABS }, (_, i) => slab(i)), py = top + Math.max(0, n - 1) * (sh + 1.2) + sh / 2;
  return `<path d="M${x - 14} 6v138M${x + 138} 6v138" stroke="url(#fsteel)" stroke-width="5"/><g>${all.slice(n).join("")}</g><g class="fmove"><path d="M${CX} 0v${top}" stroke="var(--knurl)" stroke-width="3"/>${all.slice(0, n).join("")}${n ? `<g class="fpin"><path d="M${x + 116} ${f(py)}h24" stroke="var(--fill)" stroke-width="5" stroke-linecap="round"/><circle cx="${x + 145}" cy="${f(py)}" r="6.5" fill="var(--fill)"/></g>` : ""}</g>`;
}
// A chalked disc for the body; extra kg hang from it as plates, assistance is a dashed ring.
function belt(load) {
  const ps = load.plates.slice(0, 5), help = load.weight < 0, x0 = CX - (ps.length ? 24 + ps.length * 11 : 0);
  const body = `<circle cx="${f(x0)}" cy="${CY}" r="47" fill="var(--chalk)" stroke="${help ? "var(--fill)" : "var(--chalk-edge)"}" stroke-width="3"${help ? ' stroke-dasharray="9 6"' : ""}/><circle cx="${f(x0)}" cy="${CY}" r="34" fill="none" stroke="var(--chalk-edge)" stroke-width="1.5"/><text x="${f(x0)}" y="${CY}" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="800" fill="#15171a">${help ? esc(String(load.weight).replace("-", "−")) : "BW"}</text>`;
  const chain = ps.length ? `<path d="M${f(x0 + 47)} ${CY}h16" stroke="var(--knurl)" stroke-width="4" stroke-dasharray="5 3"/>` : "";
  let x = x0 + 64;
  return `<g class="fmove">${body}${chain}${ps.map((kg, i) => { const p = PLATE_LOOK[kg], at = x; x += p.w + 2; return `<g class="fp" data-side="r" data-kg="${kg}" data-i="${i}"><rect x="${f(at)}" y="${f(CY - p.h / 2)}" width="${p.w}" height="${p.h}" rx="4" fill="${p.fill}" stroke="${p.edge}" stroke-width="1.5"/></g>`; }).join("")}</g>`;
}
const DEFS = `<defs><linearGradient id="fsteel" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#f3f5f7"/><stop offset=".45" stop-color="#b3bac1"/><stop offset="1" stop-color="#6b727a"/></linearGradient></defs>`;
export function stageSvg(load, label) {
  const draw = { barbell, dumbbell, stack, belt }[load.kind] || dumbbell;
  // a horizontal line has no box height, so the shaft uses a plain colour through CSS (see .fshaft)
  return svg("fstage k-" + load.kind, STAGE_W, STAGE_H - 22, label, DEFS + `<g class="flift">${draw(load)}</g>`, 11);
}

// This week as a barbell: one plate a side per workout, empty outlines up to the weekly target.
const WEEK_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export function weekBar({ done = 0, target = 0, label = "" }) {
  const d = Math.min(7, Math.max(0, done)), n = Math.max(d, Math.min(7, Math.max(0, target))), W = 320, mid = W / 2, cy = 34;
  let g = `<rect x="6" y="${cy - 3}" width="${W - 12}" height="6" rx="3" fill="var(--steel)"/>`, x = 46;
  for (let i = 0; i < n; i++) {
    const p = PLATE_LOOK[WEEK_PLATES[i]], h = 60 - i * 5, on = i < d;
    for (const s of [-1, 1]) g += `<rect class="wp ${on ? "on" : "off"}" style="--i:${i};--s:${s}" x="${s < 0 ? mid - x - 12 : mid + x}" y="${cy - h / 2}" width="12" height="${h}" rx="3"${on ? ` fill="${p.fill}" stroke="${p.edge}"` : ' fill="none"'} stroke-width="1.5"/>`;
    x += 14.5;
  }
  g += `<rect x="${mid - 44}" y="${cy - 9}" width="4" height="18" rx="2" fill="var(--steel)"/><rect x="${mid + 40}" y="${cy - 9}" width="4" height="18" rx="2" fill="var(--steel)"/>`;
  return svg("fweek", W, 68, label, g);
}

// Front and back figure. Each entry: [muscle group, path of the left half or the whole, mirrored?]. Drawn on a 100 x 200 grid.
const BASE = "M50 6c7 0 11 5 11 12s-4 13-11 13-11-6-11-13S43 6 50 6zM44 31h12l2 7c8 2 17 3 20 11l5 24 5 25-6 2-8-23-5-14-2 20 2 14c4 16 5 27 3 44l-2 36h-9l-4-34-5-31h-4l-5 31-4 34h-9l-2-36c-2-17-1-28 3-44l2-14-2-20-5 14-8 23-6-2 5-25 5-24c3-8 12-9 20-11z";
const FRONT = [
  ["Shoulders", "M33 41c-7 1-10 5-11 12l8 2 5-11z", 1], ["Chest", "M35 44c5-3 10-3 14-2v16c-6 3-13 2-16-3z", 1], ["Biceps", "M22 56l7 2-3 15-7-2z", 1],
  ["Core", "M41 62c6 2 12 2 18 0l-1 28c-5 5-11 5-16 0z", 0], ["Quads", "M35 100l12 6-3 38h-8c-3-16-4-30-1-44z", 1]
];
const BACK = [
  ["Shoulders", "M33 41c-7 1-10 5-11 12l8 1 4-9z", 1], ["Back", "M36 42l13-4v46l-9-4-5-20z", 1], ["Triceps", "M22 55l7 2-3 17-7-2z", 1],
  ["Hamstrings & Glutes", "M35 96c5-4 10-4 14-1v14l-4 36h-8c-3-16-5-33-2-49z", 1], ["Calves", "M36 150h8l-2 26h-5c-2-9-3-17-1-26z", 1]
];
const figure = (parts, levels, dx) => `<g transform="translate(${dx} 0)"><path class="bm-base" d="${BASE}"/>${parts.map(([m, d, two]) => { const p = `<path d="${d}"/>`; return `<g class="bm l${Math.min(3, Math.max(0, levels[m] | 0))}" data-m="${esc(m)}">${p}${two ? `<g transform="translate(100 0) scale(-1 1)">${p}</g>` : ""}</g>`; }).join("")}</g>`;
export function bodyMap(levels, label) { return svg("fbody", 210, 200, label, figure(FRONT, levels || {}, 0) + figure(BACK, levels || {}, 110)); }
// The barbell as a standalone picture (canvas), where the page's CSS variables do not exist.
export function pictureSvg(load, fill) {
  const c = { "--clip": "#d6dade", "--knurl": "#5d646c" };
  return stageSvg(load, "").replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="400" font-family="Arial,Helvetica,sans-serif" ').replace(/var\((--[a-z]+)\)/g, (m, k) => c[k] || fill).replace('stroke="url(#fsteel)" stroke-width="7"', 'stroke="#b3bac1" stroke-width="7"');
}
