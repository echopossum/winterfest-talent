# 03: Caught-up message and unscored list

**What to build:** When neither the Just Performed nor the On Stage Act is waiting for the Judge and nothing is on their screen, the Judging page says "You're caught up. The next Act appears here when it goes On Stage." If the Judge still has earlier Performed Acts they haven't scored, it adds "You haven't scored N earlier Acts:" followed by each Act title as a button that puts that Act on screen for scoring. Those Acts also stay in the Act list. Covers spec decisions 3 (caught-up and unscored-list outputs) and 5 in `.scratch/judging-selection/spec.md`.

**Blocked by:** 01 (Default to Just Performed and keep the Act on screen)

**Status:** ready-for-agent

- [ ] The selection module outputs caught up when nothing is on screen and `defaultActId` is null, plus the unscored list (every listed Act, which in that state is the earlier Performed Acts the Judge hasn't scored)
- [ ] Unit tests cover caught up with an empty scorable list, caught up with earlier unscored Acts, and not caught up while an Act is on screen or a default exists
- [ ] The caught-up message replaces the existing "There are no Acts to score right now" message
- [ ] With earlier unscored Acts, the message adds "You haven't scored N earlier Acts:" and one button per Act (its Act title). Tapping a button puts that Act on screen
- [ ] When a new Just Performed or On Stage Act appears, it goes on screen automatically and the caught-up message disappears (ticket 01's default rule)
- [ ] Works the same for an Admin scoring on behalf of a Judge, using that Judge's Scorecards
- [ ] The Svelte changes pass the Svelte MCP `svelte-autofixer` cleanly
- [ ] `npm run verify` passes
