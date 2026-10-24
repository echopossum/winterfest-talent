# 06: Serialise Scorecard recording with moves

**What to build:** A Judge's Scorecard can never land on an Act that is being moved off stage at the same moment. Recording a Scorecard takes the same show-wide lock as lifecycle moves before it checks that the Act is On Stage or Performed, so a concurrent Send to Back, Undo Performed or Mark Performed either happens entirely before or entirely after the Scorecard is recorded. Covers spec stories 24 and 32.

**Blocked by:** 02 (Expand: introduce moveAct with today's behaviour)

**Status:** resolved

- [ ] Recording a Scorecard (including Scoring on Behalf) takes the lifecycle lock inside its transaction before reading the Act and the On Stage Act
- [ ] The lock order with the existing Categories lock is the same everywhere it is taken (documented in a comment where the locks are taken), so the two cannot deadlock
- [ ] Concurrency test against Postgres: a Scorecard recorded at the same time as a move that changes the On Stage Act either lands on an Act that is On Stage or Performed after both finish, or is refused with `invalid_act_state`; it never lands on a demoted Checked In Act
- [ ] Existing Scorecard and Category-lock tests still pass
- [ ] `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
