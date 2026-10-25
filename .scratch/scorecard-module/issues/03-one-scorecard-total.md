# 03: One Scorecard Total; Results only ranks

**What to build:** The Scorecard Total and the Act Score each have exactly one definition, in TypeScript in `scorecards.ts`. Results asks the Scorecard module for Act Scores and only ranks. Admins see the same Results as before. Covers spec decision 3 (`.scratch/scorecard-module/spec.md`).

**Blocked by:** 01 (Gather the Scorecard module)

**Status:** ready-for-agent

- [ ] `actScores(db)` in `scorecards.ts` returns, per Act with Scorecards, `{ actScore, scorecardCount }`, with each Scorecard's total from `scorecardTotal`; it is not re-exported from `index.ts`
- [ ] `getResults` loads the non-Withdrawn Acts, attaches each Act's score (Act Score 0, 0 Scorecards when it has none) and sorts by Act Score descending, then Stage Number ascending; `rank`, `tied`, `short`, `shortCount`, `panelSize` and Finalist `contact` behave as before
- [ ] `scorecardTotalSql` is deleted and nothing computes a Scorecard Total in SQL
- [ ] Tests (through `getResults`): Acts with no Scorecards rank with Act Score 0; equal Act Scores fall back to Stage Number ascending; an Act's Act Score equals the sum of the Scorecard Totals that `listScorecardsForAct` reports for it
- [ ] Existing `results.test.ts` tests pass unchanged
- [ ] `npm run verify` passes
