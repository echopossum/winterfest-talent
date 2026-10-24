# 17: Results

**What to build:** An Admin-only Results page ranks every non-Withdrawn Act by Act Score (the sum of its Scorecard Totals). Each Act shows how many Scorecards it has against the current Judging Panel size, and short Acts are prominently highlighted so missing Scorecards are caught before Finalists are chosen. Tied Acts are shown with equal rank, not silently ordered. The top 5 positions include the Lead Performer's email and phone so the team can contact Finalists, and a tie at the cut-off includes every tied Act. Covers spec stories 78–82.

**Blocked by:** 12 (Judging: submit a Scorecard)

**Status:** ready-for-agent

- [x] Results query (Admin only): non-Withdrawn Acts with Act Score, Scorecard count, Judging Panel size (current count of accounts with the Judge role), and a shortfall flag
- [x] Ranking uses equal rank for ties (for example 1, 2, 2, 4), and the page marks ties visibly
- [x] Email and phone are returned only for Acts ranked within the top 5, extended to every Act tied at the cut-off; nothing else carries contact details
- [x] A prominent completeness summary (for example "3 Acts are missing Scorecards")
- [x] Results are never exposed to Judges, Staff, users with no role, or anonymous actors
- [x] Tests: summed Act Score; shortfall flags; tie ranking; contact details only for the top 5, including ties at the cut-off; Withdrawn Acts excluded; permission boundary for every actor kind

## Comments

- Domain read is `getResults` in `src/lib/server/show/results.ts` (new file); page at `/admin/results`. Rank is competition ranking, so contact details for `rank <= 5` include every Act tied at the cut-off. Panel size is a live count of Judge-role accounts.
