# 04: Refuse moves that would strand a Scorecard

**What to build:** A mistaken click at the check-in desk, backstage or in Admin can no longer leave a Judge's Scorecard on an Act that cannot be scored. The lifecycle module enforces the invariant "an Act with Scorecards is always On Stage, Performed, or Withdrawn": Undo check-in and Send to Back are refused for a scored Act, Undo Performed is refused while the current On Stage Act is scored, and an Admin cannot withdraw a scored Act that has not Performed. Each refusal shows a clear message in the existing error display. An Admin can still withdraw a Performed Act, which removes it from Results. Covers spec stories 1, 2, 5, 6, 15, 16, 19, 22, 23, 25, 36.

**Blocked by:** 02 (Expand: introduce moveAct with today's behaviour), 03 (Test fixtures reach states through real moves)

**Status:** resolved

- [ ] `undoCheckIn` refused when the Act has any Scorecard: `invalid_act_state`, message says the Act has already been scored
- [ ] `sendToBack` refused when the Act has any Scorecard: `invalid_act_state`, same reason
- [ ] `undoPerformed` refused when the current On Stage Act has any Scorecard and is not the Act being moved: `invalid_act_state`, message says to mark the On Stage Act Performed first
- [ ] `withdraw` refused when the Act has a Scorecard and has not Performed: `invalid_act_state`, message says to mark it Performed first
- [ ] Admin `withdraw` of a Performed Act still succeeds (scored or not), and the Act leaves Results
- [ ] No move deletes, moves or edits Scorecards
- [ ] The refusals reach the check-in desk, Backstage and Admin Act pages through the existing error display; any Svelte change goes through the Svelte MCP `svelte-autofixer` until clean
- [ ] Database tests cross each guarded move with Scorecards (refused when scored, allowed when not), plus Admin withdraw of a scored Performed Act removing it from Results
- [ ] The transition table's pure tests include the guards
- [ ] `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
