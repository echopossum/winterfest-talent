# 07: Make "not Withdrawn" one definition, and route account deletion through the module

**What to build:** Results, audio downloads, the role-change warning and the Lead Performer's current Act all agree on what counts as active, because they all use the lifecycle module's `notWithdrawn` predicate. Deleting an account withdraws its Acts through the module's `bulkWithdrawForAccount`, with the same timestamp rules as a single withdraw: an Act that has not Performed is withdrawn, a Performed Act stays in Results, and every Act is detached from the deleted account. Covers spec stories 3, 4, 31.

**Blocked by:** 02 (Expand: introduce moveAct with today's behaviour)

**Status:** resolved

- [ ] Every inline "status is not Withdrawn" check in the show module (Results, audio downloads, the users module ×2, the current-Act lookup) uses `notWithdrawn`
- [ ] The partial unique index enforcing one non-Withdrawn Act per owner stays as it is (schema unchanged); a comment links it to `notWithdrawn`
- [ ] `bulkWithdrawForAccount` exported from the lifecycle module; runs inside the caller's transaction; withdraws the account's non-Withdrawn, non-Performed Acts and sets their withdrawn time
- [ ] Account deletion uses `bulkWithdrawForAccount` instead of its raw status update, then detaches all the account's Acts as today
- [ ] Database tests: deleting an account withdraws a Registered and a Checked In Act (with withdrawn time set), keeps a Performed Act in Results with no owner, and detaches all
- [ ] Existing Results, audio-downloads and users tests still pass
- [ ] `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
