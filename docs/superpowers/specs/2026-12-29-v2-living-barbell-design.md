# V2 "Living Barbell": design

Owner's request (2026-12-29): revamp the app: unique, cool, practical, more engaging, more user friendly, neater; surprise me. Direction shown in chat and approved the same day ("go ahead"). This is item 8 (V2) of docs/roadmap-v1-features.md, moved ahead of items 4-7.

## Why
The owner and friends should enjoy opening the app. Today the workout screen pushes weight, reps and Log set below the fold; no screen is recognisably Iron Log; logging a set gets almost no reaction.

## Goals
1. A set can be logged without scrolling on a 360x640 phone and up.
2. One idea carries the design: a barbell whose plates show the real load.
3. Finishing a set, an exercise, a record and a workout each get a clear, short reaction.
4. Nothing is lost: same data, same features, Arabic, light/dark, reduced motion, offline.

## Not in scope
Firestore schema or rules, new social features, new dependencies, the Android build, deploying, removing the old looks (that is the switch-over, after the owner approves V2 on a phone).

## Must not happen
The main address changes for anyone before the owner says so; the animation delays logging; an estimate is shown as fact.

## Approaches
- **A. V2 as a layout at `/v2` on the existing page (picked).** Uses the named-parts system of Looks 2.0. One data layer, every action kept; the switch is one line.
- B. A separate new page. Freedom, but two copies of about 3,900 lines of logic to keep in step.
- C. Restyle Classic in place. Cheapest, but changes the live app at once and cannot be compared.

## Design
- **Address:** `/v2` serves the same page with `data-look="forge"`. Its accent is stored apart (`ironlog.accent.v2`), so the main address keeps its look. The look picker, tiles and "New looks" card are hidden there.
- **Visual language:** rubber gym floor (neutral, flecked) in dark and light; calibrated plate colours (25 red, 20 blue, 15 yellow, 10 green, 5 white, 2.5 black, 1.25 steel) mean weight everywhere; Big Shoulders Display for names and numbers, IBM Plex for text (Arabic keeps its face). Accent presets: Iron (yellow, default), Carbon (orange), Bloom (rose), Blue, Green, Violet. Flat solid surfaces, no glass.
- **Workout:** full screen, no header or tab bar; own history entry, Back returns to Today, where the open workout shows as "Resume". Order: close/day/time, exercise strip, name with last time and advice, stage, logged sets as chips, set type, weight and reps, Log button. Options, change day, add buttons and tags follow below.
- **Stage by equipment:** barbell (20 kg bar; EZ bar 10 kg) with plates per side and the sum in words; dumbbell; weight stack with a pin (machines, cables); plate belt for bodyweight. A barbell load that plates cannot make exactly says what is left over. The figures are a loading guide: the app does not know the gym's bar.
- **Reactions:** weight change slides plates; logging lifts the bar and vibrates; a record bends it and stamps PR; the Log button drains as the rest countdown and stays tappable; when the target is met the main button becomes Next exercise or Finish workout.
- **Recap:** total moved with a comparison, sets, minutes, records, XP, body map of muscles worked, share picture (made on the phone, shared only by the person's tap).
- **Today:** one main card (Start / Resume / Done), the week as plates on a bar with empty outlines up to the target, then level, cardio, food.
- **Progress:** body map of the last 7 days leads the Overview; charts draw in once on opening.
- **Tab bar:** the current tab sits in a plate that rolls to the next tab.
- **Reduced motion:** every movement is skipped; the end state shows.

## My calls (owner can overrule)
Yellow as the default accent; no sounds beyond the existing rest beep; 7-day window for the body map; the comparison objects.

## Checks
Pure modules unit-tested; every named part drawn once; UI tests at 360x640 and 390x844 in English/Arabic and light/dark; the whole existing suite stays green (main address unchanged).
