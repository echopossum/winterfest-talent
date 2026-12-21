# 08: Admin shows On Stage, and Status sorts in show order

**What to fix:** The Admin Acts list shows "Checked In" for the On Stage Act. Mark it On Stage, using the stage module's On Stage rule rather than a new query. Sorting by Status follows show order: Registered, Checked In, On Stage, Performed, Withdrawn. Just Performed never appears in Admin.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/lib/act-display.ts`: `statusLabels` has no On Stage. Define the sort order beside the labels.
- `src/lib/server/show/admin-acts.ts` (`listAllActs`) and `src/lib/server/show/stage.ts`.
- `src/routes/admin/acts/+page.svelte`: the Status column and its sorting.

## Acceptance criteria

- [x] Show-module test: the Admin Acts read marks exactly the On Stage Act, and none when the Running Order is empty.
- [x] Unit tests: the On Stage label, and the show-flow sort order.
- [x] Browser check, recorded here: the On Stage Act shows On Stage, and sorting by Status ascending and descending follows show order.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

Browser check not done by the implementer; left for the orchestrator on the integration branch.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): #9 reads ON STAGE in the list and on its detail page; Status ascending: Registered, Checked In, On Stage, Performed; descending reverses it.
