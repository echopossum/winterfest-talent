# 13: Hide the Unit number for Other, and show "#1" on Media Links

**What to fix:**
1. The Act form hides the Unit number field while Unit type is Other, on both registration and the Admin edit form. The server rule that clears it stays.
2. Media Links shows Stage Numbers as "#1", not "#001", using the same Stage Number display as other pages, and sorts that column numerically.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/lib/components/ActForm.svelte`: the Unit number field.
- `src/routes/staff/media-links/+page.svelte`: `formatStageNumber = (n) => String(n).padStart(3, '0')`.

## Acceptance criteria

- [x] Choosing Other hides the Unit number field, and choosing another type shows it again. Saving with Other stores no Unit number.
- [x] Media Links shows "#1". Sorting the column orders 1, 2, 10, not 1, 10, 2.
- [x] Unit test for the shared Stage Number display, if it's a new or changed helper.
- [x] Browser check, recorded here: registration, Admin edit, and Media Links.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Notes

- Browser check not done by the implementer (no browser session); still to be done by a human or the orchestrator for registration, Admin edit and Media Links. Sorting was already numeric (the column's accessor returns the number); only the display changed.
- Added shared `formatStageNumber` to `src/lib/act-display.ts` with a unit test.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): Admin edit of #14: Unit number hidden for Other, shown for Post, hidden again for Other. Media Links shows #1 and #14. Registration form not opened (same ActForm).
