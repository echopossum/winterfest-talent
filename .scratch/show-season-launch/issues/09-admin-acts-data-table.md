# 09: Admin Acts data table

**What to build:** Admins see every Act in a table they can sort (Stage Number, name, Unit, status) and filter by typing, and expand a row to see that Act's Performers, Unit and Council, contact details, Media Link, status history timestamps, and links to its detail and edit pages. This ticket creates the shared data table (shadcn-svelte's TanStack Table pattern) and the shared confirmation dialog for destructive actions, which later tickets reuse. See spec step 3, "Data tables", and user stories 48–50, 58.

**Blocked by:** 08 (Restyle foundation).

**Status:** resolved

- [ ] A shared data table supports column sorting, a text filter, optional expandable rows, and scrolls horizontally inside its box at phone width
- [x] The Admin Acts list uses it with sorting by Stage Number, name, Unit and status, and a text filter
- [x] Expanding a row shows Performers, Unit and Council, contact details, Media Link (new tab, `rel="noopener noreferrer"`), status history timestamps, and links to detail and edit
- [ ] A shared confirmation dialog exists for destructive actions, shown in the destructive color, and the Admin Acts page uses it for any destructive action it offers
- [x] Any new display formatting (for example timestamps) is a pure helper with its own tests
- [x] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`

## Comments

Unmet:

- Criterion 1 (shared table, horizontal scroll at phone width) is unticked. The table, sorting, filter and expandable rows exist, but scrolling inside its box at phone width was not checked in a browser. It relies on shadcn's table container (`overflow-x-auto`) and no-wrap cells.
- Criterion 4 (confirmation dialog) is unticked. `ConfirmDialog` exists with a destructive-color confirm button, but the Admin Acts page offers no destructive action (withdraw and restore live on the Act detail page), so it isn't used there yet.

Notes:

- The filter is now client-side over all Acts (name, Stage Number, unit, council, unit number, other performers) instead of the server `getAllActs` search text.
- Added `@tanstack/table-core` v8 plus shadcn-svelte `table`, `alert-dialog` and `input`; the CLI's `tailwind-variants` downgrade was reverted.
