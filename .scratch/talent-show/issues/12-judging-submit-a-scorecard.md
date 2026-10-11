# 12: Judging: submit a Scorecard

**What to build:** A Judge opens Judging and picks an Act from a dropdown of the On Stage Act and the Performed Acts they haven't scored yet, with the On Stage Act pre-selected. The Act's description and Performer names show above the form. They score each Category with radio buttons from 0 to its maximum. Submit stays disabled until every non-Bonus Category is scored, and a blank Bonus Category counts as 0. A confirmation dialog shows the Act, each score, and the Scorecard Total, and tells them the Scorecard can't be changed afterwards except by an Admin. The dropdown refreshes every 3 seconds without disturbing a half-filled Scorecard. Once the first Scorecard exists, Categories are locked. Covers spec stories 46–54, 56 (no access to Results or others' Scorecards), 57, and 72.

**Blocked by:** 07 (Backstage), 09 (Admin: users and roles), 11 (Admin: Categories)

**Status:** ready-for-agent

- [ ] Scorecards schema: Act, Judge user, entered-by user, created at, last-edited-by, last-edited-at; unique on (Act, Judge). Scorecard scores schema: Scorecard, Category, score.
- [ ] Judge's dropdown query: the On Stage Act first, then Performed Acts by most recent `performed_at`, excluding Withdrawn Acts and Acts this Judge already has a Scorecard for
- [ ] Only the dropdown's options query polls; the in-progress Scorecard form state is never reset by a refresh
- [ ] Submit Scorecard form: target must be On Stage or Performed; Scorecard belongs to the submitting Judge, with entered-by set to the Judge; every non-Bonus Category needs a whole number from 0 to its maximum; a blank Bonus Category is stored as 0; a duplicate gives "duplicate Scorecard"
- [ ] Confirmation dialog before final submit, with Act, per-Category scores, and Scorecard Total
- [ ] Judges can't edit or delete Scorecards
- [ ] A Judge who owns an Act can score it like any other
- [ ] Categories Locked: create, update, reorder, and delete are rejected while at least one Scorecard exists; the Categories page shows the lock
- [ ] Judging page is available to Judges (Admin access to Judging comes with Scoring on Behalf in ticket 16)
- [ ] Tests: dropdown contents and ordering; target-state rule; one per Judge per Act; required vs Bonus Categories; range and whole-number checks; Categories Locked; permission boundary for every actor kind
