# 03: Test fixtures reach states through real moves

**What to build:** Tests can only build Act states that production can reach. The shared Act factory inserts a Registered Act and then walks it to the requested state with `moveAct` (as a staff or Admin actor it creates), so a factory-built Performed Act has the same timestamps as a real one. Tests that need ordering or tied queue times use the `now` option instead of raw writes. A lint rule stops raw status writes from creeping back into tests. Covers spec stories 34 and 35.

**Blocked by:** 02 (Expand: introduce moveAct with today's behaviour)

**Status:** resolved

- [ ] The Act factory reaches Registered, Checked In, Performed and Withdrawn by real moves; its existing `at` option maps to `now`
- [ ] A factory-built Performed Act keeps its queue time, as production does
- [ ] The audio-downloads test helper that takes a status builds that status by moves too
- [ ] Every test that writes an Act's status directly (in the users, audio-downloads and check-in tests) is rewritten to use moves; the check-in tiebreak test builds its tied queue times with `now`
- [ ] Tests that write timestamps directly for ordering (for example Recently Performed) use `now` instead, where they also change status
- [ ] An ESLint rule in the existing architecture-rule style bans setting `status` through a direct update of Acts in test files, with a message pointing at `moveAct`
- [ ] No test asserts behaviour that relied on the old fixture drift; any test that changes meaning is called out in the ticket's comments
- [ ] `npm run verify` passes

## Answer

Implemented on branch `act-lifecycle`.
