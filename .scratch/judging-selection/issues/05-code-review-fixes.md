# 05: Code review fixes

**What to build:** Fix the findings from the two-axis code review of `judging-selection` against `main`. Fix the bugs test-first through the selection module where possible. The only behaviour changes are the caught-up Act list and the two bug fixes below. Spec: `.scratch/judging-selection/spec.md`.

**Blocked by:** 01, 02, 03, 04

**Status:** resolved

Behaviour:

- [x] **The submitted Act no longer comes back on screen after submit.** After `submitScorecard` resolves, the page may still hold the list from before the submit (with the just-submitted Act as Just Performed and default). The effect that fixes the selection could then put that Act back on screen, so the next default would never take over and a resubmit would fail.
  - Make the selection ignore the Acts this page just submitted until the scorable list drops them, for example with an `exclude` input to the selection module.
  - Unit-test it: an Act submitted while still in the list (and still its default) is not put back on screen, and the next default goes on screen instead.
- [x] **Switch goes to the Act the notice named.** The discard-confirmation Switch must go to the Act the notice named when the Judge tapped Switch. Capture it when the dialog opens instead of reading `view.notice` again when they confirm.
- [x] **The Act list shows in the caught-up state.** When caught up and earlier unscored Acts exist, the Act list (with its disabled "Choose an Act" placeholder) shows as well as the caught-up message and the buttons, as ticket 03 and spec decision 6 say.

Standards and clean-up (no behaviour change):

- [x] **One value for the Act on screen.** Merge `selectedId` and `lastSeen` into one piece of page state holding the Act on screen. `pick` and submit set it directly. The selection module returns the fresh listed copy of that Act when there is one, otherwise the held copy, otherwise the default.
  - The effect shrinks to the single transition "nothing on screen and the module selected a default, so fix it on screen", with a comment explaining why an effect is needed (the default arrives by poll, not by user input).
  - Run the whole `+page.svelte` through `svelte-autofixer` (async on). Any suggestion that remains must be only about this deliberate effect and the polling effect.
- [x] **One status type, with names that don't clash.** There is a single definition of the scorable status union (`justPerformed | onStage | performed`), shared by the server and the selection module. Its type and labels are renamed so they no longer clash with `ActStatus`/`statusLabels` in `act-display.ts` (for example `ScorableStatus` and `scorableStatusLabels`).
- [x] **One place for status wording.** The notice copy and the option labels use the shared labels, so the glossary term "Just Performed" appears as written. Remove `notice.kind` (it duplicates `act.status`), and collapse the repeated status checks into one map.
- [x] **No duplicated ordering in `scorecards.ts`.** The "most recent performance" ordering is defined once and reused by both queries.
- [x] **`unscored` is honest.** Either drop the alias or make its name and doc comment describe exactly what it holds.
- [x] **The selection module lives in `src/lib/`.** Move it and its test next to `act-display.ts`, following that convention.
- [x] `npm run verify` passes
