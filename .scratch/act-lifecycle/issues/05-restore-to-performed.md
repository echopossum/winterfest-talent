# 05: Restore a once-Performed Act to Performed

**What to build:** An Admin who withdrew a Performed Act by mistake can undo it completely. Restoring an Act that had Performed brings it back as Performed with its check-in, queue and performed times and its Scorecards intact, so it reappears in Results and Recently Performed as before. Any other Withdrawn Act is restored to Registered with its check-in and queue times cleared, so it goes through check-in again rather than jumping into a Running Order that has moved on. Covers spec stories 7–12.

**Blocked by:** 02 (Expand: introduce moveAct with today's behaviour), 03 (Test fixtures reach states through real moves)

**Status:** resolved

- [ ] `restore` of a Withdrawn Act with a performed time → Performed; keeps check-in, queue and performed times; clears withdrawn time
- [ ] `restore` of a Withdrawn Act without a performed time → Registered; clears check-in, queue, performed and withdrawn times
- [ ] Stage Number unchanged in both cases
- [ ] Restore of a non-Withdrawn Act → `invalid_act_state` ("This Act is not Withdrawn.")
- [ ] Restore when the owning account has another non-Withdrawn Act → `already_has_act`, in both cases
- [ ] Database test: withdraw a scored Performed Act, check it leaves Results, restore it, check it is back in Results with the same Act Score and Scorecards
- [ ] Database test: restore of a once-Checked-In Act lands on Registered and is not in the Running Order
- [ ] Admin Act page shows the restored status correctly; any Svelte change goes through the Svelte MCP `svelte-autofixer` until clean
- [ ] Transition table's pure tests cover both restore outcomes
- [ ] `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
