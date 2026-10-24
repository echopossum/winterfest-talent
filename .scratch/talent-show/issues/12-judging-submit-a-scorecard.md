# 12: Judging: submit a Scorecard

**What to build:** A Judge opens Judging and picks an Act from a dropdown of the On Stage Act and the Performed Acts they haven't scored yet, with the On Stage Act pre-selected. The Act's description and Performer names show above the form. They score each Category with radio buttons from 0 to its maximum. Submit stays disabled until every non-Bonus Category is scored, and a blank Bonus Category counts as 0. A confirmation dialog shows the Act, each score, and the Scorecard Total, and tells them the Scorecard can't be changed afterwards except by an Admin. The dropdown refreshes every 3 seconds without disturbing a half-filled Scorecard. Once the first Scorecard exists, Categories are locked. Covers spec stories 46–54, 56 (no access to Results or others' Scorecards), 57, and 72.

**Blocked by:** 07 (Backstage), 09 (Admin: users and roles), 11 (Admin: Categories)

**Status:** ready-for-agent

- [x] Scorecards schema: Act, Judge user, entered-by user, created at, last-edited-by, last-edited-at; unique on (Act, Judge). Scorecard scores schema: Scorecard, Category, score.
- [x] Judge's dropdown query: the On Stage Act first, then Performed Acts by most recent `performed_at`, excluding Withdrawn Acts and Acts this Judge already has a Scorecard for
- [x] Only the dropdown's options query polls; the in-progress Scorecard form state is never reset by a refresh
- [x] Submit Scorecard form: target must be On Stage or Performed; Scorecard belongs to the submitting Judge, with entered-by set to the Judge; every non-Bonus Category needs a whole number from 0 to its maximum; a blank Bonus Category is stored as 0; a duplicate gives "duplicate Scorecard"
- [x] Confirmation dialog before final submit, with Act, per-Category scores, and Scorecard Total
- [x] Judges can't edit or delete Scorecards
- [x] A Judge who owns an Act can score it like any other
- [x] Categories Locked: create, update, reorder, and delete are rejected while at least one Scorecard exists; the Categories page shows the lock
- [x] Judging page is available to Judges (Admin access to Judging comes with Scoring on Behalf in ticket 16)
- [x] Tests: dropdown contents and ordering; target-state rule; one per Judge per Act; required vs Bonus Categories; range and whole-number checks; Categories Locked; permission boundary for every actor kind

## Comments

- Domain module `src/lib/server/show/scorecards.ts`: `listScorableActs`, `listScoringCategories` (any actor who can enter judging, so Admins can open the page), `submitScorecard` (role must be exactly `judge`; Admins get `not_permitted` until Scoring on Behalf in ticket 16 adds entered-by != judge).
- `submitScorecard` validates inside one transaction, and the unique index `scorecards_one_per_judge_per_act` maps to `duplicate_scorecard` (message "duplicate Scorecard"). It returns `{ id, total }`; every Category gets a stored row (blank Bonus = 0).
- On Stage = head of the Running Order (`checked_in`, by `queued_at`, then Stage Number), computed by `onStageActId`, independent of whether the Judge already scored it.
- Categories Locked is derived (`exists` Scorecard) in `categories.ts`; the check is not atomic with a concurrent first Scorecard (accepted risk).
- Remote functions in `judging.remote.ts`; the page polls only `getScorableActs` and keeps form state local.
- Test factory `anActInState` now takes `{ at }` and sets `queued_at` for checked-in Acts.
- Migration `0003_scorecards.sql`; renumber if another ticket also added `0003`.
