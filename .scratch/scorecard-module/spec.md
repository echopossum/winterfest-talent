# Spec: Gather the Scorecard module

Status: ready-for-agent

Vocabulary follows `CONTEXT.md`. Relevant ADRs: `docs/adr/0003-remote-functions-and-async-svelte.md` (remote functions are thin adapters; the show module stays framework-agnostic), `docs/adr/0004-act-lifecycle-one-module-show-wide-lock.md` (lifecycle lock and lock order) and `docs/adr/0005-scorecard-writes-share-the-categories-lock.md` (introduced by this spec, already written).

## Problem Statement

Scorecards are spread over four shallow modules in `src/lib/server/show/`: `scorecards.ts` (submitting, scorable Acts, `completeScores`), `admin-scorecards.ts` (editing, deleting, the Admin's view of an Act's Scorecards), `my-scorecards.ts` (a Judge's own Scorecards) and `scorecard-queries.ts` (loading scores and the Scorecard Total). `results.ts` sums Scorecard Totals in SQL.

Because nothing owns Scorecards, the rules around them live with each caller and disagree:

- `submitScorecard` takes the lifecycle lock and then the Categories lock. `editScorecard` takes neither, and `deleteScorecard` is a bare delete with no transaction, even though deleting the last Scorecard changes Categories Locked. Both are safe today only because of an undocumented row-lock argument (see ADR 0005).
- The Scorecard Total is defined twice: `scorecardTotal` in TypeScript for the read views, and `scorecardTotalSql` for Results. Only a comment keeps them equal.
- `onStageActId` is a private query in `scorecards.ts`, and `act-lifecycle.ts` repeats the same query by hand.

## Solution

One Scorecard module, `src/lib/server/show/scorecards.ts`, owns submitting, editing and deleting Scorecards under one lock rule, the single definitions of Scorecard Total and Act Score, and every Scorecard read view. `results.ts` only ranks. Behaviour visible to Judges and Admins is unchanged.

## Decisions

1. **Lock rule.** Submit, edit and delete each run inside one private helper in `scorecards.ts` that opens a transaction and takes `lockCategories(tx, 'score')` (shared). Submit additionally takes `lockActLifecycle(tx)` before the Categories lock (ADR 0004 order). Edit and delete do not take the lifecycle lock. `deleteScorecard` becomes a transaction. No concurrency tests are added: none of the gaps is a live bug (ADR 0005).
2. **Categories Locked stays derived** from whether any Scorecard exists; deleting the last Scorecard unlocks Categories. `CONTEXT.md` already says so (updated with this spec). The existing test of that behaviour stays.
3. **One Scorecard Total, one Act Score, both in TypeScript.** `scorecardTotal` stays the only definition of a Scorecard Total. A new `actScores(db)` in `scorecards.ts` returns, per Act that has Scorecards, `{ actScore, scorecardCount }`, computed from `scorecardTotal`. `getResults` loads the non-Withdrawn Acts, attaches each Act's score (0 and 0 Scorecards when it has none), and sorts in TypeScript by Act Score descending, then Stage Number ascending, as the SQL does today. Ranks, ties, `short`, `shortCount`, `panelSize` and Finalist contact details are unchanged. `scorecardTotalSql` is deleted.
4. **Module shape.** `scorecards.ts` holds:
   - writes: `submitScorecard`, `editScorecard`, `deleteScorecard`;
   - rules: `completeScores`, `scorecardTotal`;
   - read views: `listMyScorecards`, `listScorecardsForAct`, and the private score loader (`withScores`);
   - `actScores`, for Results;
   - Judging helpers: `listScorableActs`, `listJudgingPanel`, `listScoringCategories`, and the private `scoringJudgeId` (Scoring on Behalf).

   `admin-scorecards.ts`, `my-scorecards.ts` and `scorecard-queries.ts` are deleted. Their tests (`admin-scorecards.test.ts`, `my-scorecards.test.ts`) are merged into `scorecards.test.ts`. Types `AdminScorecard`, `MyScorecard`, `ScorableAct`, `ScoreInput` move with their functions.
5. **`onStageActId`** moves to `act-queries.ts` beside `runningOrder` and is exported from there (not from `index.ts`). `scorecards.ts` and `act-lifecycle.ts` (`loadScorecardFacts`) both use it.
6. **`show/index.ts`** re-exports exactly the same public names as today, now from `scorecards.ts`. `actScores` is not re-exported. Remote functions and Svelte files need no change.

## Testing Decisions

- Tests reach the module through `#lib/server/show/index.ts`, as today. `actScores` is tested through `getResults`, not directly.
- A good test asserts observable behaviour (returned totals, Results rows and ranks, error codes, Categories Locked), never lock calls or query shape.
- Every existing Scorecard, Results and Categories test keeps passing unchanged apart from the file it lives in.
- New or tightened tests:
  - Deleting a Scorecard that doesn't exist still fails with `validation_failure`; deleting the last Scorecard unlocks Categories (keep or add).
  - Results: Acts with no Scorecards rank with Act Score 0; ordering on equal Act Scores falls back to Stage Number ascending; Act Score equals the sum of the Act's Scorecard Totals as the read views report them (one definition).
- Prior art: `src/lib/server/show/scorecards.test.ts`, `admin-scorecards.test.ts`, `results.test.ts`, `categories.test.ts`, and the factories in `src/test/factories.ts`.

## Out of Scope

- Any UI, remote function or schema change.
- Storing Categories Locked or adding a latch.
- Concurrency tests for Scorecard writes.
- Moving the Judging helpers into a separate module.
- Deduplicating `listScoringCategories` with `listCategories`.

## Further Notes

- Integration branch: `scorecard-module`. `npm run verify` must pass for every ticket (tests need Docker).
- Decisions were settled in a grilling session on 2026-10-24 against architecture review candidate #4 ("Gather the Scorecard module").
