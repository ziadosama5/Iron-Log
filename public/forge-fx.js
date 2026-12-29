// Movement for V2 (loaded only at /v2). It never changes data and nothing waits for it: a tap is saved first, then drawn.
// With "reduce motion" on, every function goes straight to the end state.
import { t } from "./i18n.js";
import { kg } from "./looks/layout.js";
import { stageLoad, stageLabel, loadText } from "./looks/forge.js";
import { stageSvg, pictureSvg } from "./looks/forge-art.js";
import { loadOf } from "./plates.js";

const $ = s => document.querySelector(s);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(.2,.9,.25,1.12)";
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
const move = (el, frames, opts) => (el && el.animate && !calm() ? el.animate(frames, { easing: EASE, fill: "none", ...opts }) : null);

let shown = null, lastView = null, lastEx = null;   // shown = the load on the stage now: {ex, plates, kind}
const keyOf = p => p.map((k, i) => k + "@" + p.slice(0, i).filter(x => x === k).length);

// New plates come in from the ends; the rest stay put.
function slideIn(box, before, after) {
  const had = new Set(keyOf(before)), names = keyOf(after);
  let n = 0;
  names.forEach((name, i) => {
    if (had.has(name)) return;
    const delay = n++ * 55;
    box.querySelectorAll(`.fp[data-i="${i}"]`).forEach(g => move(g, [{ transform: `translateX(${g.dataset.side === "l" ? -120 : 120}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, delay, fill: "backwards" }));
  });
  if (!n && before.length > after.length) box.querySelectorAll(".fhalf").forEach(g => move(g, [{ transform: `translateX(${g.dataset.side === "l" ? -9 : 9}px)` }, { transform: "none" }], { duration: 260 }));
}

// The weight box changed: redraw the stage in place, so the input keeps its focus.
document.addEventListener("input", e => {
  const inp = e.target, box = $("#fstage");
  if (!box || !inp.dataset || inp.dataset.f !== "w" || inp.dataset.ex !== box.dataset.ex) return;
  const load = stageLoad(box.dataset.ex, box.dataset.bw === "1", inp.value), c = { t }, key = [box.dataset.ex, load.kind, load.weight].join("|");
  if (key === box.dataset.key) return;
  box.dataset.key = key;
  box.querySelector(".fdraw").innerHTML = stageSvg(load, stageLabel(load, c));
  box.querySelector(".fload").textContent = loadText(load, c);
  slideIn(box, shown && shown.ex === box.dataset.ex ? shown.plates : [], load.plates);
  shown = { ex: box.dataset.ex, plates: load.plates };
});

// After every redraw. Entrances play when a screen or an exercise opens, not on background syncs.
export function rendered(view) {
  const box = $("#fstage"), open = document.body.classList.contains("wk-open"), now = open ? "wk" : view;
  if (box) {
    const w = box.closest("#open-card").querySelector('input[data-f="w"]'), load = stageLoad(box.dataset.ex, box.dataset.bw === "1", w ? w.value : 0);
    if (!shown || shown.ex !== box.dataset.ex || lastView !== "wk") slideIn(box, [], load.plates);
    else if (keyOf(shown.plates).join() !== keyOf(load.plates).join()) slideIn(box, shown.plates, load.plates);
    shown = { ex: box.dataset.ex, plates: load.plates };
    if (lastEx && lastEx !== box.dataset.ex && lastView === "wk") move($("#open-card .ex-name"), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 240 });
    lastEx = box.dataset.ex;
  }
  if (now !== lastView) {
    const el = $("#view-" + view);
    if (el && !calm()) { el.classList.remove("fenter"); void el.offsetWidth; el.classList.add("fenter"); clearTimeout(el._fx); el._fx = setTimeout(() => el.classList.remove("fenter"), 1300); }
    lastView = now;
  }
}

// The bar goes up and comes down; a record goes higher and bends.
function lift(big) {
  const g = $("#fstage .flift"), up = big ? -30 : -20, ms = big ? 1150 : 620;
  if (!g || calm()) return;
  g.getAnimations().forEach(a => a.cancel());
  const part = g.querySelector(".fmove");
  move(part || g, [{ transform: "none" }, { transform: `translateY(${up}px)`, offset: .38 }, { transform: `translateY(${up}px)`, offset: big ? .62 : .46 }, { transform: "translateY(4px)", offset: .86 }, { transform: "none" }], { duration: ms, easing: "ease-in-out" });
  const deg = big ? 7 : 2.4;
  g.querySelectorAll(".fhalf").forEach(h => { const s = h.dataset.side === "l" ? -1 : 1;
    h.style.transformOrigin = "180px 75px"; h.style.transformBox = "view-box";
    move(h, [{ transform: "none" }, { transform: `rotate(${s * deg}deg)`, offset: .22 }, { transform: `rotate(${-s * deg * .4}deg)`, offset: .45 }, { transform: `rotate(${s * deg * .5}deg)`, offset: .84 }, { transform: "none" }], { duration: ms, easing: "ease-in-out" }); });
}
export function logged() {
  buzz(25); lift(false);
  const rows = document.querySelectorAll("#open-card .srow:not(.open):not(.plan)");
  move(rows[rows.length - 1], [{ transform: "scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300 });
}
export function record() {
  buzz([40, 60, 40, 60, 120]); lift(true);
  const box = $("#fstage"), layer = $("#fxlayer"); if (!box || !layer || calm()) return;
  const r = box.getBoundingClientRect(), el = document.createElement("div");
  el.className = "fstamp"; el.textContent = "PR"; el.style.left = r.left + r.width / 2 + "px"; el.style.top = r.top + r.height / 2 + "px";
  layer.replaceChildren(el);
  const a = move(el, [{ transform: "translate(-50%,-50%) rotate(-12deg) scale(2.6)", opacity: 0 }, { transform: "translate(-50%,-50%) rotate(-12deg) scale(1)", opacity: 1, offset: .16 }, { transform: "translate(-50%,-50%) rotate(-12deg) scale(1)", opacity: 1, offset: .8 }, { transform: "translate(-50%,-50%) rotate(-12deg) scale(1.05)", opacity: 0 }], { duration: 1500, easing: "ease-out" });
  if (a) a.onfinish = () => el.remove(); else el.remove();
}

// The Log button doubles as the rest clock; it can always be tapped.
export function rest(phase, clock, part) {
  const b = $('#openset [data-act="add-set"]'), on = phase === "resting" || phase === "go";
  if (!b) return;
  b.classList.toggle("resting", phase === "resting"); b.classList.toggle("restgo", phase === "go");
  if (on) { b.dataset.rest = clock; b.style.setProperty("--rest", (part * 100).toFixed(1) + "%"); } else { delete b.dataset.rest; b.style.removeProperty("--rest"); }
}

export function finished(confetti) {
  const root = $("#frecap"); if (!root) return;
  buzz([30, 50, 30, 50, 90]); if (calm()) return;
  const cv = document.createElement("canvas"); cv.className = "fconf"; $("#fxlayer").replaceChildren(cv); confetti(cv); setTimeout(() => cv.remove(), 1600);
  const big = root.querySelector("[data-count]"), end = Number(big.dataset.count) || 0, t0 = performance.now();
  (function tick(now) { const p = Math.min(1, Math.max(0, (now - t0) / 1100)); if (!big.isConnected) return; big.textContent = p < 1 ? kg(Math.round(end * (1 - Math.pow(1 - p, 3)))) : kg(end); if (p < 1) requestAnimationFrame(tick); })(t0);
}

// The share picture is drawn on the phone and only leaves it through the person's own share sheet (or as a download).
export async function share(c, { rtl }) {
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"), css = getComputedStyle(document.documentElement), fill = css.getPropertyValue("--fill").trim() || "#f2bd1d", face = css.getPropertyValue("--f-display");
  try { await document.fonts.load("900 100px " + face); } catch (e) {}
  x.fillStyle = "#141517"; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { x.fillStyle = ["#2b2e32", "#3a3e44", "#22252a", fill][i % 41 === 0 ? 3 : i % 3]; x.fillRect((i * 7919) % W, (i * 104729) % H, 3 + i % 4, 3 + (i * 3) % 4); }
  const put = (s, y, size, color, weight = 900) => { let n = size; x.textAlign = "center"; x.direction = rtl ? "rtl" : "ltr"; x.fillStyle = color; do { x.font = `${weight} ${n}px ${face}`; n -= 4; } while (n > 24 && x.measureText(s).width > W - 120); x.fillText(s, W / 2, y); };
  put(c.dateLabel, 130, 44, "#a9afb6", 700); put(t("{name} done", { name: c.dayName }), 240, 110, "#ffffff");
  const up = c.top ? 0 : 200;   // no barbell lifted: no barbell drawn, the total moves up instead
  if (c.top) { const svg = pictureSvg(loadOf(c.top.weight, { kind: "barbell", bar: c.top.bar }), fill), img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode(); x.drawImage(img, 60, 300, 960, 400); }
  put(kg(c.kgMoved), 890 - up, 230, fill); put(t("kg moved"), 960 - up, 54, "#ffffff", 700);
  const cells = [[String(c.sets), t("Sets")], [c.minutes == null ? "–" : String(c.minutes), t("Minutes")], [String(c.prs.length), t("Records")]];
  cells.forEach(([v, l], i) => { const cx = W * (rtl ? 5 - 2 * i : 1 + 2 * i) / 6; x.fillStyle = "#ffffff"; x.font = `900 96px ${face}`; x.fillText(v, cx, 1110); x.fillStyle = "#a9afb6"; x.font = `700 40px ${face}`; x.fillText(l, cx, 1165); });
  put("IRON LOG", 1285, 52, "#ffffff");
  const blob = await new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error("no picture"))), "image/png")), file = new File([blob], "iron-log.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return "shared"; } catch (e) { if (e && e.name === "AbortError") return "cancelled"; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "iron-log.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return "saved";
}
