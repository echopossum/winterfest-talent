# 01: Gather the Scorecard module

**What to build:** A pure refactor with no behaviour change. Everything about Scorecards lives in one `src/lib/server/show/scorecards.ts`, and the three shallow modules around it are gone. Covers spec decisions 4, 5 and 6 (`.scratch/scorecard-module/spec.md`).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `editScorecard`, `deleteScorecard`, `listScorecardsForAct` and `AdminScorecard` move from `admin-scorecards.ts`; `listMyScorecards` and `MyScorecard` from `my-scorecards.ts`; `scorecardTotal`, `scorecardTotalSql`, `withScores` and `CategoryScore` from `scorecard-queries.ts`, all into `scorecards.ts`. Keep their current behaviour and locking exactly as they are (ticket 02 changes locking, ticket 03 removes `scorecardTotalSql`)
- [ ] `admin-scorecards.ts`, `my-scorecards.ts` and `scorecard-queries.ts` are deleted; `results.ts` imports `scorecardTotalSql` from `scorecards.ts` for now
- [ ] `onStageActId` moves to `act-queries.ts` (exported there, not from `index.ts`), and `act-lifecycle.ts`'s `loadScorecardFacts` uses it instead of its hand-written On Stage query
- [ ] `show/index.ts` exports the same public names as before, now from `scorecards.ts`
- [ ] `admin-scorecards.test.ts` and `my-scorecards.test.ts` are merged into `scorecards.test.ts` (as `describe` blocks) and deleted, with no test removed or weakened
- [ ] No file outside `src/lib/server/show/` changes
- [ ] `npm run verify` passes
