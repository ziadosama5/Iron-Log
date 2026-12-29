// V2 "Living Barbell" screens (docs/superpowers/specs/2026-12-29-v2-living-barbell-design.md). Pure: ctx in, HTML out.
// Every builder arranges the same named parts as the Classic screen, so no action can be lost. Screens that are not redrawn here
// borrow Carbon's arrangement and take V2's colours from looks-forge.css.
import { screens as carbon } from "./carbon.js";
import { stageSvg, weekBar, bodyMap } from "./forge-art.js";
import { stageKind, barFor, loadOf } from "../plates.js";
import { likeWhat } from "../recap.js";

// The load in words. The bar is always named, because the app cannot know which bar the gym has.
const kg = n => String(Math.round(n * 100) / 100);   // plates need two decimals: 1.25
export function loadText(load, { t }) {
  const list = [...new Set(load.plates)].map(p => { const n = load.plates.filter(x => x === p).length; return n > 2 ? n + "×" + kg(p) : Array(n).fill(kg(p)).join(" + "); }).join(" + ");
  if (load.kind === "belt") return load.weight < 0 ? t("{n} kg of help", { n: kg(-load.weight) }) : load.weight > 0 ? t("Your body + {n} kg", { n: kg(load.weight) }) : t("Just your body");
  if (load.kind !== "barbell") return "";
  if (load.under) return load.weight > 0 ? t("Lighter than a {n} kg bar", { n: load.bar }) : "";
  if (!load.plates.length && !load.rest) return t("Just the {n} kg bar", { n: load.bar });
  const base = list ? t("{bar} kg bar, each side {list}", { bar: load.bar, list }) : t("Just the {n} kg bar", { n: load.bar });
  return load.rest ? base + " · " + t("{n} kg left over", { n: kg(load.rest) }) : base;
}
export const stageLoad = (ex, bw, weight) => { const kind = stageKind(ex, { bw }); return loadOf(weight, { kind, bar: barFor(ex) }); };
export const stageLabel = (load, c) => c.t("{n} kg", { n: kg(load.weight) }) + (loadText(load, c) ? ": " + loadText(load, c) : "");

function stage(c) {
  const load = stageLoad(c.ex, c.bw, c.weight), text = loadText(load, c);
  return `<div class="fstagebox" id="fstage" data-ex="${c.esc(c.ex)}" data-bw="${c.bw ? 1 : 0}" data-key="${c.esc([c.ex, load.kind, load.weight].join("|"))}"><div class="fdraw">${stageSvg(load, stageLabel(load, c))}</div><p class="fload num">${c.esc(text)}</p></div>`;
}

// The exercise card: everything needed to log a set comes first; tags and options follow below the first screen.
function workout(c) {
  const { t, esc: e } = c;
  const go = c.met && !c.done ? `<button type="button" class="btn primary fnext" data-act="done-ex" data-ei="${c.ei}">${e(c.next ? t("Next: {name}", { name: c.next }) : t("Finish workout"))}</button>` : "";
  return `<div class="card focus lk-focus fcard2${c.met ? " is-met" : ""}" id="open-card">
    ${c.nameHtml}
    <div class="finfo${c.demoHtml ? "" : " nodemo"}">${c.demoHtml}<div class="fsay">${c.lastShort ? `<div class="prev">${e(t("Last time"))}: <b dir="ltr">${e(c.lastShort)}</b></div>` : c.lastHtml}${c.adviceHtml}</div>${c.doneHtml}</div>
    ${c.avoidHtml}
    ${stage(c)}
    ${c.setsHtml}
    ${go}
    <div class="fmore">${c.lastShort ? c.lastHtml : ""}${c.tagsHtml}${c.optionsHtml}</div>
  </div>`;
}

// The full screen around the card: a close button, the day, the time, then the exercises.
function shell(c) {
  const { t, esc: e, icon } = c;
  const over = c.total > 0 && c.doneN === c.total, time = c.mins != null && !over ? t("{n} min", { n: c.mins }) : "";
  return `<div class="fshell">
    <div class="ftop"><button type="button" class="fclose" data-act="wk-close" aria-label="${e(t("Back to Today"))}">${icon("chevd", 26)}</button>
      <div class="fday"><b>${e(c.dayName)}</b><span class="ftime">${e(t("{n} of {m} done", { n: c.doneN, m: c.total }))}${time ? " · " + e(time) : ""}</span></div></div>
    ${c.chipsHtml}
    ${c.mainHtml}
    ${over && !c.finished ? `<button type="button" class="btn primary" data-act="wk-resume">${e(t("See your recap"))}</button>` : ""}
    <div class="fadds">${c.addsHtml}</div>${c.cardioHtml}
    <div class="fchange">${c.dayRow}</div>
  </div>`;
}

const mapLegend = c => `<div class="flegend"><span><i class="l1"></i>1–4</span><span><i class="l2"></i>5–9</span><span><i class="l3"></i>10+</span><span>${c.esc(c.t("Sets"))}</span></div>`;

function recap(c) {
  const { t, tn, esc: e, kg } = c, like = likeWhat(c.kgMoved);
  const cell = (v, label, cls = "") => `<div class="fcell ${cls}"><b class="num"${cls === "count" ? ` data-count="${v}"` : ""}>${e(v)}</b><span>${e(label)}</span></div>`;
  return `<div class="frecap" id="frecap">
    <p class="fkick">${e(c.dateLabel)}</p><h2>${e(t("{name} done", { name: c.dayName }))}</h2>
    <div class="fbig"><b class="num" data-count="${c.kgMoved}">${e(kg(c.kgMoved))}</b><span>${e(t("kg moved"))}</span></div>
    ${like ? `<p class="flike">${e(t("About {n} × {thing}", { n: like.n, thing: t(like.name).toLocaleLowerCase() }))}</p>` : ""}
    <div class="fcells">${cell(c.sets, t("Sets"))}${cell(c.minutes == null ? "–" : c.minutes, t("Minutes"))}${cell("+" + c.xp, "XP")}</div>
    ${c.prs.length ? `<div class="card fprs"><b>${e(tn("{n} new record", "{n} new records", c.prs.length))}</b><span>${c.prs.map(e).join(" · ")}</span></div>` : ""}
    ${Object.keys(c.levels).length ? `<div class="card fworked"><h3>${e(t("What you worked"))}</h3>${bodyMap(c.levels, t("What you worked") + ": " + Object.keys(c.levels).map(m => c.nameOf("muscle", m)).join(", "))}${mapLegend(c)}</div>` : ""}
    <div class="row frow"><button type="button" class="btn primary grow" data-act="recap-share">${e(t("Share picture"))}</button><button type="button" class="btn grow" data-act="wk-close">${e(t("Back to Today"))}</button></div>
    <p class="prev">${e(t("Tap any exercise above to edit it."))}</p>
  </div>`;
}

// Today: one thing to do, then this week.
function mainCard(c) {
  const { t, tn, esc: e } = c, a = c.active, n = c.next;
  const levels = Object.fromEntries((a ? a.muscles : n ? n.muscles : []).map(m => [m, 2]));
  const map = Object.keys(levels).length ? `<div class="fmini" aria-hidden="true">${bodyMap(levels, "")}</div>` : "";
  const start = d => `<button type="button" class="chip" data-act="start-day" data-id="${e(d.id)}">${e(d.name)}</button>`;
  if (a) return `<section class="card fmain${a.complete ? " is-done" : ""}"><div class="fmtop"><div class="fmtxt"><span class="fkick">${e(t(a.complete ? "Workout complete" : "In progress"))}</span><h2>${e(a.name)}</h2><p>${e(t("{n} of {m} done", { n: a.done, m: a.total }))} · ${e(tn("{n} set", "{n} sets", a.sets))}</p></div>${map}</div>
    <button type="button" class="btn primary fgo" data-act="wk-resume">${e(t(a.complete ? "See your recap" : "Resume workout"))}</button></section>`;
  if (!c.hasDays || !n || c.switching) return c.dayPickerHtml;
  const others = c.days.filter(d => d.id !== n.id);
  return `<section class="card fmain"><div class="fmtop"><div class="fmtxt"><span class="fkick">${e(t(c.scheduled && c.isToday ? "Planned for today" : "Up next"))}</span><h2>${e(n.name)}</h2><p>${e(tn("{n} exercise", "{n} exercises", n.count))}${n.last ? " · " + e(t("last {d}", { d: n.last })) : ""}</p></div>${map}</div>
    ${n.exNames.length ? `<ol class="fexs">${n.exNames.slice(0, 6).map(x => `<li>${e(x)}</li>`).join("")}</ol>` : ""}
    <button type="button" class="btn primary fgo" data-act="start-day" data-id="${e(n.id)}">${e(t("Start {name}", { name: n.name }))}</button>
    <div class="fother"><span class="label">${e(t("Or train"))}</span><div class="chips">${others.map(start).join("")}<button type="button" class="chip" data-act="start-free">${e(t("Free workout"))}</button></div></div></section>`;
}
function week(c) {
  const { t, tn, esc: e } = c, s = c.streak, left = s.target - s.thisWeek;
  const line = left > 0 ? tn("{n} workout to go", "{n} workouts to go", left) : t("Bar loaded. Week done.");
  return `<section class="card fweekcard"><div class="row"><h3 class="grow">${e(t("This week"))}</h3><b class="num fwk">${e(s.thisWeek)} / ${e(s.target)}</b></div>
    ${weekBar({ done: s.thisWeek, target: s.target, label: t("{n} of {m} workouts this week", { n: s.thisWeek, m: s.target }) })}
    <p class="prev">${e(line)}${s.weeks ? " · " + e(tn("{n} week in a row", "{n} weeks in a row", s.weeks)) : ""}</p></section>`;
}
function today(c) {
  return `<div class="ftoday">${c.dateHtml}${mainCard(c)}${week(c)}${c.deloadHtml}${c.hintHtml}${c.journeyHtml}${c.heroHtml}${c.cardioHtml}${c.foodHtml}</div>`;
}

function overview(c) {
  const { t, esc: e } = c, sets = c.setsByMuscle || {};
  const rows = Object.entries(sets).sort((a, b) => b[1] - a[1]);
  const map = c.levels ? `<section class="card fmapcard"><h3>${e(t("Muscles, last 7 days"))}</h3><div class="fmaprow">${bodyMap(c.levels, t("Muscles, last 7 days"))}<ul>${rows.map(([m, n]) => `<li class="${n ? "" : "zero"}"><span>${e(c.nameOf("muscle", m))}</span><b class="num">${n}</b></li>`).join("")}</ul></div>${mapLegend(c)}</section>` : "";
  return `<h2>${e(t("Overview"))}</h2>${map}${c.statsHtml}${c.trainingHtml}${c.strengthHtml}${c.weightHtml}${c.yearHtml}${c.caloriesHtml}`;
}

export const screens = { ...carbon, today, workout, "workout.screen": shell, "workout.done": recap, "progress.overview": overview };
