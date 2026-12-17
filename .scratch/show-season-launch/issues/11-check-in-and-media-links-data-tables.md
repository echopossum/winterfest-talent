# 11: Check-In and Media Links data tables

**What to build:** At the check-in desk, Staff search a table of Acts and expand a row to confirm Performers and Unit before checking an Act in, within seconds and from a phone. The audio person's Media Links page becomes a sortable table (by Stage Number and by changed-at) matching the rest of the app, with no row expansion. See spec step 3, "Data tables", and user stories 53–55.

**Blocked by:** 09 (Admin Acts data table).

**Status:** resolved

- [x] Check-In uses the shared data table with a text filter; expanding a row shows Performers and Unit; checking in still works as before
- [x] Media Links uses the shared data table, sortable by Stage Number and changed-at (newest first), with no expansion; links open in a new tab with `rel="noopener noreferrer"`; the CSV export is still offered
- [x] Changed-at times use a tested pure display helper (shared with ticket 09's if one exists), with the Catppuccin Yellow "changed" badge where the spec calls for it
- [ ] Both pages work at phone width, with controls at least 44 px tall on Check-In
- [x] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`

## Comments

- Criterion "Both pages work at phone width, with controls at least 44 px tall on Check-In" is left unticked: the table scrolls inside its box and Check-In buttons, sort headers and expand toggles are `min-h-11` or `size-11` (via a new `tall` prop on `DataTable`), but I did not look at either page in a browser or at phone width.
- The spec doesn't say when the Yellow "changed" badge shows, and no "last pass" time is stored. I chose "changed within the last 24 hours" (`isRecentlyChanged` in `src/lib/act-display.ts`, tested). Changed times use the existing `formatTimestamp`.
- Check-In now loads the whole to-check-in list once and filters in the browser (Stage Number, names, Council, unit number) rather than searching on the server per keystroke.
- Media Links starts in the server's Stage Number order; the Changed header sorts newest first on first click.
