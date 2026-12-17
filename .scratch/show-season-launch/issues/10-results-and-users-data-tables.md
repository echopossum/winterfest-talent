# 10: Results and Users data tables

**What to build:** Admins manage Users in a sortable, filterable table whose expanded row holds the role controls, and review Results in a table whose rows expand to show each Judge's Scorecard Total and which Scorecards are missing, so they can check before choosing Finalists. See spec step 3, "Data tables", and user stories 51–52, 58.

**Blocked by:** 09 (Admin Acts data table).

**Status:** resolved

- [x] The Users list uses the shared data table, sortable and filterable, with role controls in the expanded row
- [x] Revoking a role or deleting an account goes through the shared confirmation dialog
- [x] Results uses the shared data table; expanding a row shows each Judge's Scorecard Total and any missing Scorecards
- [x] Results rules are unchanged; only presentation changes
- [ ] Both pages work at phone width
- [x] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`

## Comments

- "Both pages work at phone width" is left unticked: I did not open either page in a browser. Both use the shared DataTable, which scrolls sideways inside its own box, and the role and action buttons are 44 px tall, but that is unchecked.
- Results rules are untouched. The expanded row reads the existing Judging Panel and per-Act Scorecard queries; `judgeScorecardTotals` (src/lib/results-display.ts, unit-tested) lines the panel up against the Scorecards to show missing ones.
- Users role controls are buttons in the expanded row (not a select) so that revoking can be cancelled from the shared confirmation dialog. Revoking a role and deleting an account both use it. The "give the role anyway" warning for an Act owner is unchanged.
- Page markup was not exercised in a browser or by tests, per the spec.
