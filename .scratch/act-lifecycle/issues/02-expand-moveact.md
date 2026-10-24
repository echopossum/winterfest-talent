# 02: Expand: introduce moveAct with today's behaviour

**What to build:** A new Act lifecycle module inside the show module becomes the one place that changes an Act's status, without changing what any user sees. `moveAct(actor, db, actId, move, { now }?)` handles all seven moves (`checkIn`, `undoCheckIn`, `sendToBack`, `markPerformed`, `undoPerformed`, `withdraw`, `restore`) exactly as they behave today, and always returns the moved Act with its Performers. The seven existing move exports become one-line delegates to `moveAct`, so remote functions and existing tests keep working unchanged. This is the expand step of an expand–contract; ticket 08 contracts. Covers spec stories 13, 14, 17, 18, 20, 21, 26–30, 33.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [ ] A pure transition table lists, per move: from-states, to-state, who may make it, and which timestamps are set, kept or cleared (see the spec's Implementation Decisions). It matches today's behaviour in this ticket; tickets 04 and 05 change it
- [ ] `markPerformed` keeps the queue time; `undoPerformed` relies on it to return the Act to its previous Running Order position
- [ ] Permission checks go through the existing role-area checks; owner withdraw reuses the existing owner change block (Lead Performer only while allowed; Admin from any non-Withdrawn state). No direct role comparisons
- [ ] Every move runs in a transaction holding a show-wide transaction-scoped advisory lock, using the same mechanism as the Categories lock, with its own lock key
- [ ] Wrong state → `invalid_act_state` with the existing move-specific messages; wrong actor → `not_permitted`; withdrawing a Withdrawn Act is a no-op returning the Act; restore with a second active Act → `already_has_act`
- [ ] `now` option overrides the clock for every timestamp the move sets; defaults to the current time; not exposed through any remote function
- [ ] `notWithdrawn` SQL predicate exported from the module (adoption is ticket 07)
- [ ] `moveAct` and `notWithdrawn` exported through the show module's index
- [ ] The seven existing exports delegate to `moveAct`; the shared guarded-update helper is no longer used by them
- [ ] Pure tests: every move/state pair in the table, every pair not in the table rejected, timestamp effects per move
- [ ] Database tests through `moveAct`: each legal move from each from-state for each permitted actor; refused for other actors and states
- [ ] All existing tests still pass; `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
