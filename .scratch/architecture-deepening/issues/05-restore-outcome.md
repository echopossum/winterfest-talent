# 05: The Admin Restore confirmation shows what Restore will do

**What to build:** The Admin view of a Withdrawn Act says what Restore would return it to, Performed or Registered, taken from the restore row of the transitions table. The Admin Act page's Restore confirmation reads that value instead of checking the performed time itself. The wording is unchanged. Spec: `.scratch/architecture-deepening/spec.md`, section "The transitions table owns its guards" (Restore outcome).

**Blocked by:** 03 (transitions own their guards), 04 (Act views)

**Status:** ready-for-agent

- [ ] The Admin view carries the Restore outcome for a Withdrawn Act, and none for an Act that isn't Withdrawn.
- [ ] The outcome comes from the transitions table's restore row. No second copy of the rule exists.
- [ ] The Admin Act page's Restore confirmation reads it:
  - "returns it to Performed with its Scorecards and Stage Number" for an Act that had Performed;
  - "returns this Act to Registered … will need to check in again" otherwise.
- [ ] Tests through the Admin read (prior art: the Admin Acts tests) cover a Withdrawn Act that had Performed, one that hadn't, and an Act that isn't Withdrawn. The planner tests cover the restore row's outcome.
- [ ] No general "available moves" list is added. The page still picks its buttons by status.
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] `npm run verify` passes
