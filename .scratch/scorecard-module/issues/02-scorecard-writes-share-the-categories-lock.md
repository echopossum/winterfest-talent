# 02: Every Scorecard write takes the shared Categories lock

**What to build:** Submitting, editing and deleting a Scorecard all go through one private transaction helper in `scorecards.ts` that takes `lockCategories(tx, 'score')`, so the lock rule is visible in one place. Submitting also takes the lifecycle lock first. Covers spec decisions 1 and 2 (`.scratch/scorecard-module/spec.md`) and ADR 0005.

**Blocked by:** 01 (Gather the Scorecard module)

**Status:** ready-for-agent

- [ ] One private helper in `scorecards.ts` opens the transaction and takes the shared Categories lock; it optionally takes `lockActLifecycle` first (ADR 0004 order), and only `submitScorecard` asks for that
- [ ] `submitScorecard`, `editScorecard` and `deleteScorecard` all use the helper; `deleteScorecard` now runs in a transaction
- [ ] The helper's comment states the rule and points to ADR 0005 instead of re-arguing it; the old ad-hoc lock comments in `submitScorecard` go
- [ ] Deleting a missing Scorecard still fails with `validation_failure`; deleting the last Scorecard still unlocks Categories (test exists or is added); a duplicate Scorecard still maps to `duplicate_scorecard`
- [ ] No concurrency tests are added (spec, Out of Scope)
- [ ] `npm run verify` passes
