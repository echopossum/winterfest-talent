# 06: Results shows Contact Details for every Act

**What to build:** Results shows every Act's Contact Details, not only the top 5, so the show's team can reach the next-best Act if a Finalist doesn't respond in time. This is the one deliberate behaviour change in the spec. It reverses story 81 of the original talent-show spec. Spec: `.scratch/architecture-deepening/spec.md`. See **Results** in `CONTEXT.md` (already updated).

**Blocked by:** 04 (Act views)

**Status:** ready-for-agent

- [ ] The Results view includes Contact Details for every non-Withdrawn Act. The top-5 restriction is gone.
- [ ] The Results page shows email and formatted phone on every row. Its search still matches them.
- [ ] The Results test "carries contact details only for the top 5" is rewritten to assert Contact Details on every row. The Contact Details table test is updated to match.
- [ ] Results stays Admin-only (the permissions test is unchanged).
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] `npm run verify` passes
