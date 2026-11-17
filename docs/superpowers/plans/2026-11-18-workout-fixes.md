# Workout fixes (sub-project 29): owner's phone feedback, 2026-11-18

Branch `workout-fixes` (from `standalone-prep`). The owner left the run to Claude overnight, so the design choices below were made
without a brainstorm; each one is written down so the owner can overrule it. Nothing is deployed until the owner says "deploy".

## The five comments and the decisions

| # | Owner's comment | Cause found in the code | Decision |
|---|---|---|---|
| 1 | Logging a set is awkward: the weight/reps steppers sit at the top of the card, the planned rows and the ✓ further down, so you scroll up and down for every set | `classicFocus` order: last time, target, Bodyweight, weight, reps, set type, action, table, planned rows | **One "set row" logger.** Logged sets, then the NEXT set as an open row holding everything you need (weight and reps steppers side by side, set-type segmented control, a full-width "✓ Log set N" button), then the remaining planned rows as quiet previews. Tapping a logged row turns THAT row into the open editor (Save / Cancel). Last time + advice sit right above the list; Target, Bodyweight and Remove exercise move to a small "Options" fold under the list. |
| 2 | Adding / changing exercises is crowded (too many per muscle); search mixes in other muscles (legs on a push day) | `suggestionsFor` uses `LIB` (all 1,314); search runs over `ALL_EX` with no ranking by the day's muscles; the Days editor shows every muscle's chips inline | **One exercise picker sheet** (`#exsheet`) for the workout AND the Days editor: search box, a row of muscle tabs (the day's muscles first, then "All"), a short list per tab (curated exercises only, 8 rows with picture, "Show more" adds the dataset ones). Search ranks the day's muscles first and puts other muscles behind "N more in other muscles". Days editor: the inline chip wall is replaced by "+ Add exercise" (opens the picker in day mode) and each exercise row gets "Swap" (picker on that exercise's muscle, replaces it in place). |
| 3 | The advisor says "under 8 reps" after 15 reps with a slightly lighter weight | `suggestNext` judges at the HEAVIEST weight of last session: one heavier set of 6 reps then 15s at a lighter weight → "low" | Judge at the **working weight** = the heaviest weight at which at least one working set reached the bottom of the range; only when no set reached it, keep today's "build up to min" at the top weight. `whyFor` uses the same weight. |
| 4 | The Bodyweight switch shows on every exercise | `bwHtml` is always drawn | Show it only when it can apply: `bwApplies(name, on)` (bodyweight.js) = it is on, or the library default is bodyweight, or the exercise is not in the library (typed). Barbell/dumbbell/machine/cable exercises never show it. |
| 5 | Reordering exercises in Edit day needs many ↑ taps | ↑/↓ buttons only | **Drag to reorder** with a ≡ handle per row (pointer events, works with touch and mouse; auto-scroll near the edges; swipe-between-tabs ignored while dragging). The handle also takes ArrowUp/ArrowDown for keyboards. ↑/↓ buttons removed. Pure helper `moveItem(list, from, to)` in plan-tools.js. |

## Tasks (run one after another: they all touch public/index.html)

Every task: test first (see it fail), `npm test` green, Arabic for every new string in `public/lang-ar.js`, Carbon + Bloom builders
(`public/looks/carbon.js`, `bloom.js`) keep every named part exactly once (`tests/looks-today.test.js`), one commit.

1. **Advisor working weight** (progression.js `suggestNext` + `whyFor`, tests in tests/progression.test.js). Model: sonnet.
2. **Bodyweight switch only where it applies** (`bwApplies` in bodyweight.js + tests; `bwHtml` empty otherwise). Model: haiku.
3. **Drag to reorder in Edit day** (`moveItem` + tests; handle, pointer drag, keyboard, CSS; swipe guard). Model: sonnet.
4. **Exercise picker sheet** (shared sheet, muscle tabs, curated-first lists, day-first search, Days editor "+ Add exercise" and "Swap"). Pure ranking helper unit-tested. Model: sonnet.
5. **Set row logger** (workout card restructure in Classic + both looks; CSS; tests-ui selectors updated). Model: sonnet.
6. **Whole-branch review** (Claude, Opus), fixes, full `tests-ui` run, `looks-matrix`, sw VERSION bump, CLAUDE.md + docs/README.md + checkpoint.

Ledger: `.superpowers/sdd/workout-fixes/progress.md`.
