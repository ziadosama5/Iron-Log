# V2 everywhere, shared plans, my plates (sub-project 31)

The owner asked (2026-12-29) for every screen to be special, plans that can be shared with or made for a friend, plates without 25 kg, and every known fault fixed.

## Shared plans
- `plans/{from_to}`: `{from, to, title, note, days, status: sent|used, updated}`. `days` is one JSON text (rules cannot loop; at most 16,000 characters). One per direction between two accepted friends; sending again replaces it.
- Sender writes and may take it back; receiver may only mark it `used` or delete it. Only the two can read it. Removing or blocking a friend deletes both directions; so does Delete my account.
- Two ways to start: **my own plan**, or **build one for them** (goal, days, experience, equipment, through `buildPlan`). Then edit (swap, remove, title, note) and send.
- The receiver never gets a plan applied by itself: they look, then *Replace my days* or *Add to my days*. History is never touched. Exercises their gym or injuries rule out are marked. A received document is never trusted: `cleanSharedDays` rebuilds it.
## My bar and plates
- `settings.rack = {bar, plates}`; absent = 20 kg bar, no 25 kg plates (the owner's gym). Set on Plan > My Gym.
## Finished screen
- No external load: the big number is reps (or seconds held), also on the share picture.
## Look: every screen has one idea from the gym floor
| Screen | Idea |
|---|---|
| Plan | the week is a plate rack; every training day is a plate with its own colour |
| My Gym | plates you own, equipment you can tick, exercises unlocked as the big number |
| Body | a scale dial with the target on it |
| Lifts | the best set, drawn as the loaded bar |
| Goals | level plate, badge wall with all nine families |
| Coach | the most important tip on a chalkboard |
| History | one plate per workout with the date in it |
| Friends | everyone's bar, loaded with one plate per workout |
| Friend page | a balance beam that tips to whoever is ahead |
| Challenges | the same loaded bars as lanes to the finish |
| Me | a membership card |
## Kept
`/classic` stays as the test bench of the logic both designs share (202 UI checks).
