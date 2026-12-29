// V2 "Living Barbell" screens (docs/superpowers/specs/2026-12-29-v2-living-barbell-design.md). Pure: ctx in, HTML out.
// Every builder arranges the same named parts as the Classic screen, so no action can be lost. Screens that are not redrawn here
// borrow Carbon's arrangement and take V2's colours from looks-forge.css.
import { screens as carbon } from "./carbon.js";
import { stageSvg, weekBar, bodyMap, disc, dial, beam, raceBar } from "./forge-art.js";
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
  const { t, tn, esc: e, kg } = c, like = likeWhat(c.kgMoved), big = c.big || { n: c.kgMoved, unit: "kg moved" };
  const cell = (v, label, cls = "") => `<div class="fcell ${cls}"><b class="num"${cls === "count" ? ` data-count="${v}"` : ""}>${e(v)}</b><span>${e(label)}</span></div>`;
  return `<div class="frecap" id="frecap">
    <p class="fkick">${e(c.dateLabel)}</p><h2>${e(t("{name} done", { name: c.dayName }))}</h2>
    <div class="fbig"><b class="num" data-count="${big.n}">${e(kg(big.n))}</b><span>${e(t(big.unit))}</span></div>
    ${c.reps && big.n !== c.reps ? `<p class="prev">${e(t("+ {n} reps with your own body", { n: c.reps }))}</p>` : ""}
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

// ---- Plan: the week is a plate rack, every training day is a plate with its own colour ----
function planWeek(c) {
  const e = c.esc;
  return `${c.tipHtml}<div class="card frackcard"><div class="frackrow">${c.cells.map(d => `<button type="button" class="fslot${d.today ? " is-today" : ""}" data-act="wd-pick" data-wd="${d.wd}" aria-pressed="${d.open}"><span class="fsl">${e(d.label)}</span>${d.i < 0 ? '<span class="fpeg" aria-hidden="true"></span>' : disc(d.i, d.i + 1)}<span class="fsn">${e(d.name)}</span></button>`).join("")}</div></div>${c.pickerHtml}`;
}
function dayCard(c) {
  const { t, tn, esc: e } = c, levels = Object.fromEntries((c.muscles || []).map(m => [m, 2]));
  return `<div class="card fdaycard${c.next ? " is-next" : ""}"><button class="daysum" data-act="edit-day" data-id="${e(c.id)}" aria-expanded="false">
      <span class="fdh">${disc(c.n - 1, c.n)}<span class="fdt"><span class="dayname">${e(c.name)}</span><span class="prev">${[c.next ? t("Up next") : "", c.wds.join(" · "), tn("{n} exercise", "{n} exercises", c.exCount)].filter(Boolean).map(e).join(" · ")}</span></span>${(c.muscles || []).length ? `<span class="fdm" aria-hidden="true">${bodyMap(levels, "")}</span>` : ""}</span>
      ${c.listHtml}</button>
    <div class="row">${c.trainHtml}</div></div>`;
}
function gym(c) {
  const { t, esc: e } = c;
  return `<h2>${e(t("My Gym"))}</h2><div class="card fcount"><b class="num">${e(c.kg(c.exercises))}</b><span>${e(t("exercises you can do"))}</span></div>${c.introHtml}${c.groupsHtml}${c.injuriesHtml}${c.endHtml}`;
}
// ---- Progress ----
function body(c) {
  const d = c.dial, art = d ? dial({ ...d, label: c.t("{n} kg", { n: d.now }) + (d.goal != null ? ". " + c.t("Target {n} kg", { n: d.goal }) : "") }) : "";
  const form = c.profileIsForm ? c.profileHtml : "", line = c.profileIsForm ? "" : c.profileHtml;
  return `<h2>${c.esc(c.t("Body"))}</h2><div class="fscale">${art}${d && d.goal != null ? `<p class="fkey"><i></i>${c.esc(c.t("Target {n} kg", { n: d.goal }))}</p>` : ""}${c.quickHtml}</div>${form}${c.entryHtml}${c.trendHtml}${c.recentHtml}${line}`;
}
function lifts(c) {
  const b = c.best; let art = "";
  if (b) { const load = stageLoad(b.ex, b.bw, b.w); art = `<div class="card fbest"><span class="fkick">${c.esc(c.t("Best set"))}</span><b class="num" dir="ltr">${c.esc(b.text)}</b><div class="fdraw">${stageSvg(load, stageLabel(load, c))}</div><p class="fload">${c.esc(loadText(load, c))}</p></div>`; }
  return c.headHtml + art + c.chartHtml + c.statsHtml + c.tableHtml + c.noteHtml;
}
function goals(c) {
  const { t, esc: e } = c, l = c.level;
  const lv = l ? `<div class="card flevel">${disc(l.level - 1, l.level, "big")}<div class="fdt"><span class="fkick">${e(t("Level {n}", { n: l.level }))}</span><b class="dayname">${e(l.title)}</b><span class="ebar" aria-hidden="true"><i style="width:${Math.round(100 * l.into / Math.max(1, l.needed))}%"></i></span><span class="prev">${e(t("{a} / {b} XP to level {n}", { a: l.into, b: l.needed, n: l.level + 1 }))}</span></div></div>` : "";
  return `<h2>${e(t("Goals"))}</h2>${lv}${c.streaksHtml}${c.wallHtml || c.badgesHtml}${c.targetHtml}`;
}
function coach(c) { return `<h2>${c.esc(c.t("Coach"))}</h2><div class="fcoach">${c.noticeHtml}${c.tipsHtml}</div>${c.moreHtml}${c.disclaimerHtml}`; }
function history(c) {
  const e = c.esc; let month = null;
  const rows = c.items.map(it => `${it.month !== month && (month = it.month) ? `<h3 class="fmonth">${e(it.month)}</h3>` : ""}<div class="card lk-hist fhist" data-open="${e(it.date)}" tabindex="0"><div class="fdh">${disc(it.i, it.num)}<span class="fdt"><span class="dayname">${e(it.name)}</span><span class="prev">${e(it.dateLabel)}</span><span class="fsum">${it.summaryHtml}</span></span></div><div class="fhfoot"><div class="lk-hchips">${it.chipsHtml}</div>${it.deleteHtml}</div></div>`).join("");
  return `<h2>${e(c.t("History"))}</h2>${c.summaryHtml}<div class="stack">${rows}</div>${c.moreHtml}${c.backupHtml}`;
}
// ---- Friends: everyone's bar, one plate per workout ----
const crown = '<svg class="i f fcrown" aria-hidden="true"><use href="#i-crown"/></svg>';
function lane(c, r, of) {
  const e = c.esc;
  return `<div class="flane${r.isMe ? " me" : ""}"><div class="flh"><span class="frank num">${r.rank == null ? "–" : r.rank}</span>${r.avatarHtml}<span class="nm">${r.nameHtml}${r.isMe ? " " + e(c.t("(you)")) : ""}</span>${r.rank === 1 && r.value > 0 ? crown : ""}<b class="num">${e(r.text)}</b></div>${r.value == null ? "" : raceBar(r.value, of)}</div>`;
}
function friendRows(c) {
  return `<div class="card">${c.segHtml}${c.ready ? c.rows.map(r => lane(c, r, Math.max(c.metric === "week" ? 5 : 1, ...c.rows.map(x => x.value || 0)))).join("") : `<p class="prev" style="margin:0">${c.esc(c.t("Loading…"))}</p>`}</div>`;
}
function friends(c) { return `<h2>${c.esc(c.t("Friends"))}</h2>${c.requestsHtml}${c.boardHtml}${c.friendsHtml}${c.manageHtml}`; }
function find(c) {
  const { t, esc: e } = c;
  return `${c.cardHtml}${c.reportHtml}${c.username ? `<div class="fname"><span>${e(t("Friends find you as"))}</span><b dir="ltr">@${e(c.username)}</b></div>` : ""}`;
}
function friendPage(c) {
  const { t, esc: e } = c, d = c.duel; if (!d) return c.headHtml + c.bodyHtml + c.duoHtml + c.tableHtml + c.actionsHtml + c.reportHtml;
  const won = k => d.rows.filter(r => r.leader === k).length, me = won("me"), them = won("them"), tilt = me + them ? (them - me) / (me + them) : 0;
  const say = me === them ? t("Neck and neck") : me > them ? t("You're ahead") : t("{name} is ahead", { name: d.who });
  const row = r => { const m = Math.max(r.mine, r.theirs, 1); return `<li><span class="fvl">${e(r.label)}</span><b class="num${r.leader === "me" ? " lead" : ""}">${e(c.kg(Math.round(r.mine)))}</b><span class="fvs" aria-hidden="true"><i class="a" style="--w:${Math.round(100 * r.mine / m)}%"></i><i class="b" style="--w:${Math.round(100 * r.theirs / m)}%"></i></span><b class="num${r.leader === "them" ? " lead" : ""}">${e(c.kg(Math.round(r.theirs)))}</b></li>`; };
  return `${c.headHtml}<div class="card fduel">${beam({ left: d.mine, right: d.theirs, tilt, label: say })}<div class="fnames"><b>${e(t("You"))}</b><b>${e(d.who)}</b></div><p class="fsayit">${e(say)}</p><ul>${d.rows.map(row).join("")}</ul><span class="prev">${e(d.last)}</span></div>${c.bodyHtml}${c.actionsHtml}${c.reportHtml}`;
}
function challengeOpen(c) {
  const board = c.rows ? `<div class="card">${c.rows.map(r => lane(c, r, c.total)).join("")}</div>` : c.boardHtml;
  return c.headHtml + c.standingHtml + board + c.resultHtml + c.actionsHtml;
}
// ---- Me: a membership card ----
function me(c) {
  const { t, esc: e } = c, cell = (v, l) => `<span><b class="num">${e(c.kg(v))}</b>${e(l)}</span>`;
  return `<section class="fmember">${disc(c.level - 1, c.level, "big")}<div class="fdt"><b class="fmname">${e(c.name)}</b><span>${c.username ? `<bdi dir="ltr">@${e(c.username)}</bdi> · ` : ""}${e(c.title)}</span></div><div class="fmcells">${cell(c.workouts, t("Workouts"))}${cell(c.badges, t("Badges"))}${cell(c.weeks, t("Weeks in a row"))}</div></section>`;
}

export const screens = { ...carbon, "plan.week": planWeek, "plan.dayCard": dayCard, "plan.gym": gym, "progress.body": body, "progress.lifts": lifts, "progress.goals": goals, "progress.coach": coach, "progress.history": history,
  "friends.board": friends, "friends.rows": friendRows, "friends.page": friendPage, "friends.find": find, "challenges.open": challengeOpen, "me.root": me, today, workout, "workout.screen": shell, "workout.done": recap, "progress.overview": overview };
