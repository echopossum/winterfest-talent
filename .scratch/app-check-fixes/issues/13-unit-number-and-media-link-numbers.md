# 13: Hide the Unit number for Other, and show "#1" on Media Links

**What to fix:**
1. The Act form hides the Unit number field while Unit type is Other, on both registration and the Admin edit form. The server rule that clears it stays.
2. Media Links shows Stage Numbers as "#1", not "#001", using the same Stage Number display as other pages, and sorts that column numerically.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Where it happens

- `src/lib/components/ActForm.svelte`: the Unit number field.
- `src/routes/staff/media-links/+page.svelte`: `formatStageNumber = (n) => String(n).padStart(3, '0')`.

## Acceptance criteria

- [ ] Choosing Other hides the Unit number field, and choosing another type shows it again. Saving with Other stores no Unit number.
- [ ] Media Links shows "#1". Sorting the column orders 1, 2, 10, not 1, 10, 2.
- [ ] Unit test for the shared Stage Number display, if it's a new or changed helper.
- [ ] Browser check, recorded here: registration, Admin edit, and Media Links.
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] `npm run verify` passes.
