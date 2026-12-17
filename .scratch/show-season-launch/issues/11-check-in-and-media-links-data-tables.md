# 11: Check-In and Media Links data tables

**What to build:** At the check-in desk, Staff search a table of Acts and expand a row to confirm Performers and Unit before checking an Act in, within seconds and from a phone. The audio person's Media Links page becomes a sortable table (by Stage Number and by changed-at) matching the rest of the app, with no row expansion. See spec step 3, "Data tables", and user stories 53–55.

**Blocked by:** 09 (Admin Acts data table).

**Status:** ready-for-agent

- [ ] Check-In uses the shared data table with a text filter; expanding a row shows Performers and Unit; checking in still works as before
- [ ] Media Links uses the shared data table, sortable by Stage Number and changed-at (newest first), with no expansion; links open in a new tab with `rel="noopener noreferrer"`; the CSV export is still offered
- [ ] Changed-at times use a tested pure display helper (shared with ticket 09's if one exists), with the Catppuccin Yellow "changed" badge where the spec calls for it
- [ ] Both pages work at phone width, with controls at least 44 px tall on Check-In
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`
