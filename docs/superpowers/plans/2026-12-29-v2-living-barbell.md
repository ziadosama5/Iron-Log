# V2 Living Barbell Implementation Plan

> **For agentic workers:** execute natively, task by task (superpowers:executing-plans), then one whole-branch review.

**Goal:** a complete V2 design at `/v2`, with the main address unchanged.
**Architecture:** V2 is look id `forge` in the named-parts layout system (`public/looks/layout.js`). Pure modules compute loads, drawings and recap figures; one DOM module (`public/forge-fx.js`) does all movement. `index.html` only gains named parts and small hooks.
**Tech stack:** plain JS modules, SVG, CSS, Web Animations. No new dependencies.
**Spec:** docs/superpowers/specs/2026-12-29-v2-living-barbell-design.md

## Global Constraints
- `/v2` only: `currentLook()` returns `forge` on that path and never stores it; accent key `ironlog.accent.v2`.
- Every string has an Arabic entry; targets >= 44 px, text >= 12 px, no sideways scroll at 360 px.
- Every movement is skipped under `prefers-reduced-motion`.
- New public files go in `APP_SHELL`. No deploy.

## Review Focus
1. Loads plates cannot make (61 kg), under the bar (15 kg), 0, negative, text, 1000 kg: right words, no crash, bounded drawing.
2. Leaving a workout (Back, close, reload) and returning: nothing lost, no stray history entries.
3. Logging two sets quickly while the lift is still moving: both saved.
4. Bodyweight, holds, custom exercises (no equipment): a sensible stage.
5. Long names, Arabic, 360x640: Log button visible without scrolling.

### Task 1: Loads (`public/plates.js`, tests/plates.test.js)
- Produces: `stageKind(name,{bw}) -> "barbell"|"dumbbell"|"stack"|"belt"`, `loadOf(weight,{kind,bar}) -> {kind,bar,plates:number[],rest,under}` (plates = one side, heaviest first), `barFor(name)`, `PLATES`.
- [ ] Failing tests: 62.5 -> [20,1.25]; 61 -> [20] rest 1; 15 -> under; NaN -> empty; 1000 capped at 9 plates. Implement, pass, commit.
### Task 2: Recap figures (`public/recap.js`, tests/recap.test.js)
- Produces: `recapOf(workout,{prs,xp,minutes}) -> {kg,sets,reps,minutes,prs,xp,muscles}`, `likeWhat(kg) -> {id,n}|null`, `muscleLevel(sets) -> 0..3`.
- [ ] Failing tests (warm-ups excluded from kg, bodyweight counts extra load only), implement, commit.
### Task 3: Drawings (`public/looks/forge-art.js`, tests/forge-art.test.js)
- Produces: `stageSvg(load,label)`, `plateSvg(kg)`, `weekBar({done,target})`, `bodyMap(levels,label)`.
- [ ] Tests: one group per plate, every MUSCLES name mapped, labels escaped. Implement, commit.
### Task 4: `/v2` address and look (`looks.js`, `layout.js`, index.html head/look code, firebase.json, sw.js, harness)
- [ ] Tests: main address never gets forge; saved look untouched after visiting /v2; accents readable. Implement, commit.
### Task 5: Screens and motion (`public/looks/forge.js`, `public/looks-forge.css`, `public/forge-fx.js`, index.html hooks)
- [ ] Named-part tests as for Carbon/Bloom, then workout shell, Today, recap, Overview, tab bar, share picture. Commit per screen.
### Task 6: UI tests (`tests-ui/v2.test.mjs`)
- [ ] Review Focus 2-5, both themes and languages, 360x640 and 390x844; full existing suites; screenshots checked by eye; fix; docs, SW version, commit.
### Task 7: Whole-branch review, then hand over a local address. No deploy.
