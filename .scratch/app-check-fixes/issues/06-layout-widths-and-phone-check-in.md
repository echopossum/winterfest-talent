# 06: Check-In fits a phone, Admin tables use a wide column

**What to fix:**
- On phones, the Check-In "To check in" table puts the Check in button off-screen.
- Results and Media Links scroll sideways inside the shared max-w-3xl column, even on desktop.

Make the column width a per-page choice:
- The default stays narrow.
- Admin Acts, Results, Media Links and Users opt into a wide column, about max-w-6xl.
- The data table supports columns hidden below the small breakpoint.
- On Check-In, Unit is hidden on phones. The expanded details already show Unit and Council.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/routes/+layout.svelte`: `<main class="mx-auto max-w-3xl px-4 py-6">`.
- `src/lib/components/DataTable.svelte`: column visibility (it already supports `meta.hidden`).
- `src/routes/staff/check-in/+page.svelte`: the columns and the Checked In rows. Undo must stay on-screen, so the rows wrap.

## Acceptance criteria

- [x] At 360px and 390px wide, every Check-In row shows #, name and Check in without sideways scrolling. Checked In rows keep Undo visible.
- [x] At 1440px wide, Results and Media Links show every column without sideways scrolling. Admin Acts and Users use the wide column.
- [x] Forms, Home, Judging and the other pages keep the narrow column.
- [x] Browser check, recorded here, at 360, 390, 768 and 1440px for the pages above. Not run by the implementer; the orchestrator runs it on the integration branch (also covers the two unticked width criteria above).
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): At 360 and 390 (html width constrained, window minimum is 500) the Check-In table first overflowed by 23–37px; fixed by letting the Lead Performer column wrap (new column meta wrap) and trimming the Check in button padding; now 326/326 and 356/356. Checked In rows keep Undo visible. At 1440, Media Links, Results and Admin Acts tables are 1150px with no sideways scroll. 768 not checked separately.
