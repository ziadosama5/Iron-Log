// Stand-ins for the Firebase SDK so the real app can run signed-in with sample data (screenshots only).
const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.toLocaleDateString("en-CA"); };   // calendar days, not 24-hour steps: a clock change (Egypt, Oct 30) must not repeat a date
const T = Date.now();
const S = (w, r, m) => ({ w, r, t: T - m * 60000 });
const items = [];
const add = (id, data) => items.push({ id, data: () => data });
add("program", { v: 2, days: [{ id: "d1", name: "Push", focus: ["Chest", "Shoulders", "Triceps"], exercises: ["Bench Press", "Overhead Press", "Lateral Raise"], weekdays: [6, 2] }, { id: "d2", name: "Pull", focus: ["Back", "Biceps"], exercises: ["Pull-up", "Barbell Row"], weekdays: [0, 3] }] });
// ?plan=<json>: answers remembered from an earlier Plan my training
const planQ = new URLSearchParams(location.search).get("plan");
add("profile", { sex: "male", height: 178, birthYear: 1996, goal: "fat-loss", goalWeight: 78, goalStart: day(30), ...(planQ ? { plan: JSON.parse(planQ) } : {}) });
const gymQ = new URLSearchParams(location.search).get("gym"), avoidQ = new URLSearchParams(location.search).get("avoid"), deloadQ = new URLSearchParams(location.search).get("deload");
add("settings", { rest: {}, seenBadges: new URLSearchParams(location.search).get("cele") ? ["workouts-1"] : ["workouts-1","workouts-10","workouts-50","workouts-100","workouts-250","kcal-10k","kcal-50k","kcal-100k","cardio-1000","cardio-5000","goal-first-kg","goal-reached","streak-4","streak-12","streak-26","food-7","food-30","pr-1","pr-10","bench-bw","squat-1.5","deadlift-2","volume-100t","volume-1000t"], ...(gymQ ? { gym: JSON.parse(gymQ) } : {}), ...(avoidQ ? { avoid: JSON.parse(avoidQ) } : {}), ...(deloadQ ? { deload: JSON.parse(deloadQ) } : {}) });
for (let i = 0; i < 10; i++) { const date = day(i * 2 + 1); add("w-" + date, { date, dayId: "d" + (1 + (i % 2)), dayName: ["Push", "Pull"][i % 2], updated: T, entries: [{ ex: "Bench Press", sets: [S(60 + i, 8, 50), S(62.5 + i, 6, 45)], done: true }, { ex: "Overhead Press", sets: [S(40, 8, 35)], done: true }] }); }
// ?streak=N: N finished weeks before this one that each met the weekly target (Barbell Row, getting heavier);
// ?stalled=1: five flat sessions of Squat, so with the two lifts that already stall there are three
{ const q = new URLSearchParams(location.search), n = Number(q.get("streak")) || 0;
  if (n) {
    const prog = items.find(x => x.id === "program").data(), sched = prog.days.filter(d => (d.weekdays || []).length).length, target = Math.min(6, Math.max(2, sched || prog.days.length));
    const sinceSat = (new Date().getDay() + 1) % 7;   // the week runs Saturday to Friday
    for (let k = 1; k <= n; k++) for (let j = 0; j < target; j++) {
      const ago = sinceSat + 7 * k - j, date = day(ago);
      if (!items.some(x => x.id === "w-" + date)) add("w-" + date, { date, dayId: "d2", dayName: "Pull", updated: T, entries: [{ ex: "Barbell Row", sets: [S(40 + (400 - ago) * 0.1, 8, 20)], done: true }] });
    }
  }
  if (q.get("stalled")) for (let i = 0; i < 5; i++) { const date = day(2 + i * 2); if (!items.some(x => x.id === "w-" + date)) add("w-" + date, { date, dayId: "d1", dayName: "Push", updated: T, entries: [{ ex: "Squat", sets: [S(100, 5, 20)], done: true }] }); } }
// ?bw=1: a bodyweight session two days ago (Push-up and Pull-up at the top of their ranges, Plank at 60 s)
if (["1", "2"].includes(new URLSearchParams(location.search).get("bw"))) add("w-" + day(2), { date: day(2), dayId: "d2", dayName: "Pull", updated: T, entries: [
  { ex: "Push-up", bw: true, sets: [S(0, 12, 40), S(0, 12, 35), S(0, 12, 30)] }, { ex: "Pull-up", bw: true, sets: [S(0, 6, 25), S(0, 6, 20), S(0, 6, 15)] }, { ex: "Plank", bw: true, sets: [S(0, 60, 10), S(0, 60, 8), S(0, 60, 6)] }] });
// ?bw=2 also: an older session from before the feature (no bw flag) of the same pull-up
// ?bw=3: only an old pull-up session that was logged with the body weight typed in (80 kg), nothing flagged
// ?kind=1: two days ago the person logged "Jump Squat" (a name the library did not know then) as a weighted lift, 10 kg x 12
// ?now=1: a workout already open today (it survives a reload, unlike one started in the test)
if (new URLSearchParams(location.search).get("now") === "1") add("w-" + day(0), { date: day(0), dayId: "d1", dayName: "Push", updated: T, entries: [{ ex: "Bench Press", sets: [S(60, 8, 5)] }, { ex: "Overhead Press", sets: [] }] });
if (new URLSearchParams(location.search).get("kind") === "1") add("w-" + day(2), { date: day(2), dayId: "d1", dayName: "Push", updated: T, entries: [{ ex: "Jump Squat", bw: false, sets: [S(10, 12, 20)], done: true }] });
if (new URLSearchParams(location.search).get("bw") === "3") add("w-" + day(4), { date: day(4), dayId: "d2", dayName: "Pull", updated: T, entries: [{ ex: "Pull-up", sets: [S(80, 5, 30), S(80, 5, 25), S(80, 5, 20)] }] });
if (new URLSearchParams(location.search).get("bw") === "2") add("w-" + day(4), { date: day(4), dayId: "d2", dayName: "Pull", updated: T, entries: [{ ex: "Pull-up", sets: [S(0, 5, 30), S(0, 5, 25), S(0, 5, 20)] }] });
// ?deloadwk=1: yesterday's workout was a deload week session (light Bench Press, flagged)
if (new URLSearchParams(location.search).get("deloadwk")) { const it = items.find(x => x.id === "w-" + day(1)), orig = it.data();
  const flagged = { ...orig, deload: true, entries: orig.entries.map(e => e.ex === "Bench Press" ? { ...e, sets: [S(30, 8, 50), S(30, 8, 45), S(30, 8, 40)] } : e) }; it.data = () => flagged; }
for (let i = 0; i < 6; i++) { const date = day(i * 5); add("b-" + date, { date, weight: 86 - i * 0.6, waist: 92 - i * 0.4, updated: T }); }
for (let i = 1; i < 6; i++) add("f-" + day(i), { date: day(i), meals: [{ id: "x" + i, name: "Lunch", kcal: 2100, protein: 150 }] });

const freshQ = new URLSearchParams(location.search).get("fresh");
if (freshQ) { const keep = freshQ === "2" ? ["settings"] : ["profile", "settings"]; items.splice(0, items.length, ...items.filter(i => keep.includes(i.id))); }
// in-memory "database" for the sharing collections
const mem = {
  "usernames/zed": { uid: "u2", displayName: "Zed", updated: 1 },
  "profiles/u2": { username: "zed", displayName: "Zed", visibility: "public", findByEmail: false, updated: 1,
    summary: { level: 7, xp: 5200, title: "Regular", badges: 9, streakWeeks: 4, foodDays: 12, workoutsWeek: 3, workouts30: 14, workoutsTotal: 120, volumeWeekKg: 18250.5, prs30: 3, lastWorkout: day(1), updated: 1 } },
  "usernames/hidden": { uid: "u3", displayName: "Hidden", updated: 1 },
  "profiles/u3": { username: "hidden", displayName: "Hidden", visibility: "private", findByEmail: false, updated: 1 }
};
if (new URLSearchParams(location.search).get("mine") === "1") {
  mem["usernames/ziad"] = { uid: "u1", displayName: "Ziad", updated: 1 };
  mem["profiles/u1"] = { username: "ziad", displayName: "Ziad", visibility: "public", findByEmail: true, updated: 1, summary: null };
  delete mem["profiles/u1"].summary;
}
const path = segs => segs.slice(1).join("/");
export const initializeApp = () => ({});
export const getAuth = () => ({ currentUser: { uid: "u1" } });
export class GoogleAuthProvider { setCustomParameters() {} }
export const signInWithPopup = () => Promise.resolve();
export const signInWithCredential = () => Promise.resolve();
export const reauthenticateWithCredential = () => { logc("reauth"); return Q.get("reauth") === "fail" ? Promise.reject(new Error("cancelled")) : Promise.resolve(); };
export const signInWithRedirect = () => Promise.resolve();
export const getRedirectResult = () => Promise.resolve(null);
let authCb = null;
export const onAuthStateChanged = (a, cb) => { authCb = cb; window.__fakeAuth = u => cb(u); setTimeout(() => cb({ uid: "u1", displayName: "Ziad", email: "ziad@example.com", emailVerified: true }), 0); return () => {}; };
export const signOut = () => { if (authCb) authCb(null); return Promise.resolve(); };
export const initializeFirestore = () => ({});
export const persistentLocalCache = () => ({});
export const persistentMultipleTabManager = () => ({});
export const collection = (...segs) => ({ path: path(segs) });
export const doc = (...segs) => ({ path: path(segs), id: segs[segs.length - 1] });
// ?echo=1: like Firestore, a write comes straight back as a new snapshot of the items collection
let itemsCb = null; const ECHO = new URLSearchParams(location.search).get("echo") === "1";
export const setDoc = (ref, data) => { logc("setDoc:" + ref.path + ":" + JSON.stringify(data)); mem[ref.path] = data; if (ECHO && itemsCb) { const i = items.findIndex(x => x.id === ref.id); const rec = { id: ref.id, data: () => data }; if (i < 0) items.push(rec); else items[i] = rec; setTimeout(() => itemsCb({ docs: items, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [1] }), 5); } return Promise.resolve(); };
// arrayUnion(...values) is a marker that merge() resolves against the stored array, like Firestore does on the server.
export const arrayUnion = (...vals) => ({ __union: vals });
const merge = (target, d) => { for (const k of Object.keys(d)) target[k] = d[k] && d[k].__union ? [...new Set([...(target[k] || []), ...d[k].__union])] : d[k]; return target; };
export const updateDoc = (ref, data) => { mem[ref.path] = merge(mem[ref.path] || {}, data); return Promise.resolve(); };
export const deleteDoc = ref => { delete mem[ref.path]; return Promise.resolve(); };
export const getDoc = ref => Promise.resolve(ref.path in mem ? { exists: () => true, data: () => mem[ref.path] } : { exists: () => false, data: () => undefined });
const Q = new URLSearchParams(location.search);
const calls = (() => { try { return JSON.parse(localStorage.getItem("__calls") || "[]"); } catch (e) { return []; } })();
const logc = n => { calls.push(n); try { localStorage.setItem("__calls", JSON.stringify(calls)); } catch (e) {} };
export const reauthenticateWithPopup = () => { logc("reauth"); return Q.get("reauth") === "fail" ? Promise.reject(new Error("cancelled")) : Promise.resolve(); };
export const deleteUser = () => { logc("account"); try { sessionStorage.setItem("__ranOnce", "1"); } catch (e) {} return Q.get("failat") === "account" ? Promise.reject(new Error("no")) : Promise.resolve(); };
export const terminate = () => { logc("terminate"); return Promise.resolve(); };
export const clearIndexedDbPersistence = () => { logc("clearIdb"); return Promise.resolve(); };
export const getDocs = ref => {
  const p = ref.path; logc("list:" + p);
  if (Q.get("failat") === "items" && p.endsWith("/items") && !window.__itemsFailed) { window.__itemsFailed = true; return Promise.reject(new Error("boom")); }
  if (p === "challenges") return Promise.resolve({ docs: CHS.map(x => ({ id: x.id, ref: { path: "challenges/" + x.id }, data: () => x.doc })) });
  if (p.startsWith("challenges/") && p.endsWith("/progress")) { const cid = p.split("/")[1], pr = (CHS.find(x => x.id === cid) || { progress: {} }).progress; return Promise.resolve({ docs: Object.entries(pr).map(([u, v]) => ({ id: u, ref: { path: p + "/" + u }, data: () => v })) }); }
  const list = p === "plans" ? plansFor(c).map(d => ({ d, path: "plans/" + d.from + "_" + d.to })) : p === "friendships" ? friendships.map((d, i) => ({ d, path: "friendships/" + d.users.join("_") })) : p === "blocks" ? blocksList.map(d => ({ d, path: "blocks/" + d.blocker + "_" + d.blocked })) : items.map(i => ({ d: i.data(), path: p + "/" + i.id }));
  return Promise.resolve({ docs: list.map(x => ({ ref: { path: x.path }, data: () => x.d })) });
};
export const writeBatch = () => { const ops = []; return { set: (r, d) => ops.push(() => { logc("set:" + r.path + ":" + JSON.stringify(d)); mem[r.path] = d; }), update: (r, d) => ops.push(() => { logc("update:" + r.path + ":" + JSON.stringify(d)); }, () => merge(mem[r.path] || (mem[r.path] = {}), d)), delete: r => ops.push(() => { logc("delete:" + r.path); delete mem[r.path]; }), commit: () => { ops.forEach(f => f()); return Promise.resolve(); } }; };
export const query = (c, ...w) => ({ ...c, w });
export const where = (f, op, v) => ({ f, op, v });
const plansFor = c => PLANS.filter(d => (c.w || []).every(x => x.op !== "==" || d[x.f] === x.v));   // sent and received are two queries
const FR = new URLSearchParams(location.search).get("friends") === "1";
const T0 = Date.now();
const friendships = FR ? [
  { users: ["u1", "u2"], requester: "u1", status: "accepted", names: { u1: "ziad", u2: "zed" }, updated: T0 - 5e6 },
  { users: ["u1", "u3"], requester: "u3", status: "pending", names: { u1: "ziad", u3: "hidden" }, updated: T0 - 4e6 },
  { users: ["u1", "u4"], requester: "u1", status: "pending", names: { u1: "ziad", u4: "mara" }, updated: T0 - 3e6 }
] : [];
const blocksList = FR ? [{ blocker: "u1", blocked: "u5", updated: T0 - 2e6 }] : [];
// ?plans=1: Zed sent me a plan (one exercise my gym may not have, one of Zed's own)
const PLANS = Q.get("plans") === "1" ? [{ from: "u2", to: "u1", title: "Zed's strong start", note: "Start light. Add weight when all sets feel easy.", status: "sent", updated: T0 - 1e6, days: JSON.stringify([{ name: "Full Body A", focus: ["Quads", "Chest", "Back"], exercises: ["Squat", "Bench Press", "Barbell Row", "Zed special"], weekdays: [6] }, { name: "Full Body B", focus: ["Shoulders"], exercises: ["Deadlift", "Overhead Press", "Lat Pulldown"], weekdays: [2] }]) }] : [];
const CH = new URLSearchParams(location.search).get("ch") === "1";
const CHS = CH ? [
  { id: "c1", doc: { owner: "u2", members: ["u2", "u1", "u3"], joined: ["u2", "u1"], names: { u1: "ziad", u2: "zed", u3: "omar" }, start: day(3), weeks: 2, end: day(-10), updated: 1 }, progress: { u2: { days: 5, updated: 1 } } },
  { id: "c2", doc: { owner: "u3", members: ["u3", "u1"], joined: ["u3"], names: { u1: "ziad", u3: "omar" }, start: day(-1), weeks: 1, end: day(-7), updated: 1 }, progress: {} },
  { id: "c3", doc: { owner: "u1", members: ["u1", "u2"], joined: ["u1", "u2"], names: { u1: "ziad", u2: "zed" }, start: day(30), weeks: 2, end: day(17), updated: 1 }, progress: { u1: { days: 9, updated: 1 }, u2: { days: 11, updated: 1 } } }
] : [];
export const onSnapshot = (col, opts, cb) => {
  if (typeof opts === "function") {
    const withId = (list, idOf) => list.map(d => ({ id: idOf(d), data: () => d }));
    let docs;
    if (col.path === "challenges") docs = withId(CHS.map(x => x.doc), d => CHS.find(x => x.doc === d).id);
    else if (col.path.startsWith("challenges/") && col.path.endsWith("/progress")) { const cid = col.path.split("/")[1], p = (CHS.find(x => x.id === cid) || { progress: {} }).progress; docs = Object.entries(p).map(([u, v]) => ({ id: u, data: () => v })); }
    else { const list = col.path === "plans" ? plansFor(col) : col.path === "friendships" ? friendships : col.path === "blocks" ? blocksList : []; docs = list.map(d => ({ data: () => d })); }
    setTimeout(() => opts({ docs, metadata: { fromCache: false } }), 10); return () => {};
  }
  itemsCb = cb; setTimeout(() => cb({ docs: items, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [1] }), 10); return () => {};
};
