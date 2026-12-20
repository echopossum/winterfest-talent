# 02: Only Performed Acts can be missing Scorecards in Results

**What to fix:** Results lists every Act that isn't Withdrawn, but flags an Act as short only when it has Performed and has fewer Scorecards than the Judging Panel. The banner's count follows the flag. Matches the updated **Results** entry in `CONTEXT.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Where it happens

- `src/lib/server/show/results.ts`: `short: r.scorecardCount < panelSize` applies to every non-Withdrawn Act.
- `src/routes/admin/results/+page.svelte`: the banner (`shortCount`) and the Short badge.

## Acceptance criteria

- [ ] Show-module tests (`results.test.ts`):
  - a Performed Act with too few Scorecards is short;
  - a Registered or Checked In Act with none is not;
  - the short count equals the number of flagged Acts.
- [ ] Acts that haven't performed still appear with their Scorecard count.
- [ ] Browser check, recorded here: with a mix of Registered, Checked In and Performed Acts, only the Performed ones with missing Scorecards show Short and are counted.
- [ ] `npm run verify` passes.
