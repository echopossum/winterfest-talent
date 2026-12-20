# 01: Default to Just Performed and keep the Act on screen

**What to build:** The core fix. On the Judging page, a Judge's default Act is the Just Performed Act if they haven't scored it, otherwise the On Stage Act if they haven't scored it, otherwise nothing. The server works the default out, so it survives a reload. Once an Act is on a Judge's screen it stays selected until they submit a Scorecard for it or pick another Act, even after it is marked Performed and the next Act goes On Stage. The Act list is ordered Just Performed, then On Stage, then older Performed Acts, with the first two labelled. Covers spec decisions 1, 2, 3 (default and "stays on screen" rules only), 6 (Act list part) and 7 in `.scratch/judging-selection/spec.md`. Vocabulary follows `CONTEXT.md` (see **Just Performed**).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `listScorableActs` returns `{ acts, defaultActId }`. Each Act has a `status` of `justPerformed`, `onStage` or `performed`, replacing the `onStage` boolean. Acts come in the order Just Performed, On Stage, then other Performed Acts by most recent performance. Which Acts are listed is unchanged: no Acts this Judge has scored, no Withdrawn Acts, no Media Link
- [ ] Just Performed is the Performed Act with the latest performed time (ties broken by the higher Stage Number). It is the same for every Judge, and `justPerformed` appears only when this Judge hasn't scored it
- [ ] `defaultActId` is the listed Just Performed Act, otherwise the listed On Stage Act, otherwise null. It is worked out for the chosen Judge when an Admin scores on behalf
- [ ] `scorecards.test.ts` covers:
  - the order and each Act's status
  - `defaultActId` when Just Performed is unscored, when only On Stage is unscored, when neither is waiting (null, with older unscored Acts still listed), and when nothing is On Stage
  - that Just Performed is the same for every Judge
  - that Undo Performed makes the previous Act Just Performed
  - withdrawing and restoring the Just Performed Act
  - an Admin scoring on behalf
- [ ] `permissions.test.ts` and `media-link.test.ts` are updated for the new result shape, with no test weakened
- [ ] A new framework-free selection module sits next to the Judging page, with unit tests beside it in the style of `act-display.test.ts`. Its rules:
  - With nothing on screen, the default goes on screen.
  - An Act on screen stays, whatever the default does.
  - An Act on screen that a refresh no longer lists stays shown from its last-seen copy.
  - The Act list options include the on-screen Act when the scorable list no longer does.
- [ ] The tests include the main scenario: A on screen, A marked Performed, B goes On Stage, and A stays selected
- [ ] The Judging page uses the module and holds no selection rules of its own:
  - An Act is fixed as soon as it is on screen, not on the first score tap.
  - Submitting clears the Act on screen so the next default takes over.
  - Changing the "Scoring for" Judge clears the selection, the last-seen copy and the entered scores.
- [ ] The Act list labels options "(Just Performed)" and "(On Stage)". Older Performed Acts have no label. When nothing is on screen, the list shows a disabled "Choose an Act" placeholder
- [ ] The existing "no Acts to score" message still shows when nothing is on screen and there is no default (ticket 03 replaces it)
- [ ] The Svelte changes pass the Svelte MCP `svelte-autofixer` cleanly
- [ ] `npm run verify` passes
