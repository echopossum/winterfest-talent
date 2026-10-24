# 08: Contract: callers use moveAct, old paths deleted

**What to build:** `moveAct` is the only way to change an Act's status anywhere in the app. Remote functions and tests call it directly, keeping remote functions thin adapters over the show module (ADR 0003), and the old per-move exports and write paths are deleted. This is the contract step of the expand–contract started in ticket 02. Users see no change.

**Blocked by:** 03 (Test fixtures reach states through real moves), 04 (Refuse moves that would strand a Scorecard), 05 (Restore a once-Performed Act to Performed), 06 (Serialise Scorecard recording with moves), 07 (Make "not Withdrawn" one definition, and route account deletion through the module)

**Status:** resolved

- [ ] Check-in, Backstage, Admin Act and "withdraw my Act" remote functions call `moveAct` through the show module's index
- [ ] "Withdraw my Act" is a lookup of the actor's current Act followed by `moveAct(…, 'withdraw')`
- [ ] The seven per-move exports (`checkIn`, `undoCheckIn`, `sendToBack`, `markPerformed`, `undoPerformed`, `withdrawAct`/`withdrawMyAct`, `restoreAct`) are removed from the show module and its index
- [ ] The shared guarded-update helper and the raw restore update are deleted; no code outside the lifecycle module writes an Act's status
- [ ] Tests that called the old exports call `moveAct`
- [ ] Recently Performed still orders by performed time descending with Stage Number descending as the tiebreak
- [ ] Smoke test against a dev server: check in, Send to Back, Mark Performed, Undo Performed, undo check-in, Lead Performer withdraw, Admin withdraw and restore all work, and a refused move shows its message
- [ ] Any Svelte change goes through the Svelte MCP `svelte-autofixer` until clean
- [ ] `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
