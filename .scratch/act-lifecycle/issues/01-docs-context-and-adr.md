# 01: Record the lifecycle rules in CONTEXT.md and ADR 0004

**What to build:** The domain docs describe the agreed Act lifecycle before any code changes, so every later ticket (and any future reader) works from the same rules. `CONTEXT.md` gains the new rules in the existing entries, and a new ADR records the two load-bearing, non-obvious decisions: the Scorecard invariant and the show-wide lock. Covers the Docs decisions in the spec.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [ ] **Withdrawn**: an Admin may withdraw a Performed Act, which removes it from Results; a scored Act that has not Performed cannot be withdrawn (mark it Performed first); restore returns an Act to Performed if it had Performed, otherwise to Registered; deleting an account never withdraws a Performed Act, it only detaches it
- [ ] **Checked In**: undoing a check-in is refused once the Act has a Scorecard
- [ ] **Send to Back** and **Performed**: refused when they would push a scored Act off stage (Send to Back of a scored Act; Undo Performed while the On Stage Act is scored)
- [ ] **Scorecard**: an Act with Scorecards is always On Stage, Performed, or Withdrawn; lifecycle moves never delete Scorecards
- [ ] New ADR 0004 "Act lifecycle is owned by one module, serialised by a show-wide lock", in the existing ADR format: the invariant, why a row lock is not enough (On Stage is derived from every Checked In Act's queue time), and that every status change, test fixtures included, goes through `moveAct`
- [ ] Existing ADRs 0001–0003 are not re-argued
- [ ] `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
