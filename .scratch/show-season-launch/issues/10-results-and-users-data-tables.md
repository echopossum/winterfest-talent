# 10: Results and Users data tables

**What to build:** Admins manage Users in a sortable, filterable table whose expanded row holds the role controls, and review Results in a table whose rows expand to show each Judge's Scorecard Total and which Scorecards are missing, so they can check before choosing Finalists. See spec step 3, "Data tables", and user stories 51–52, 58.

**Blocked by:** 09 (Admin Acts data table).

**Status:** ready-for-agent

- [ ] The Users list uses the shared data table, sortable and filterable, with role controls in the expanded row
- [ ] Revoking a role or deleting an account goes through the shared confirmation dialog
- [ ] Results uses the shared data table; expanding a row shows each Judge's Scorecard Total and any missing Scorecards
- [ ] Results rules are unchanged; only presentation changes
- [ ] Both pages work at phone width
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`
