# 02: Switch notice

**What to build:** When the Judge's default Act differs from the Act on their screen, the Judging page shows a notice naming the default Act and why: "<Act title> just performed" for a Just Performed Act, or "<Act title> is On Stage" for an On Stage Act. A Switch button puts that Act on screen. The notice stays up while the Judge enters scores. If any score is entered, Switch first asks "Discard the scores you've entered for <Act title>?", and switches only if the Judge confirms. It never appears merely because a new Act went On Stage while the Judge is scoring the Just Performed Act. Covers spec decisions 3 (notice rule) and 4 in `.scratch/judging-selection/spec.md`.

**Blocked by:** 01 (Default to Just Performed and keep the Act on screen)

**Status:** ready-for-agent

- [ ] The selection module outputs a notice (the Act it points to, and whether that Act is Just Performed or On Stage) only when `defaultActId` is set and differs from the Act on screen. Otherwise it outputs no notice
- [ ] Unit tests cover:
  - no notice when the Act on screen is the default
  - no notice when B goes On Stage while A (Just Performed, unscored) is on screen
  - a Just Performed notice when B is marked Performed while A is still on screen
  - a Just Performed notice when an older Act was picked and the Just Performed Act is unscored
  - an On Stage notice when an older Act was picked, Just Performed is scored and On Stage is unscored
  - the selection never moving in any of these cases
- [ ] The Judging page shows the notice with the Act title and a Switch button, and the notice stays visible while scores are being entered
- [ ] Switch with no scores entered puts the default Act on screen immediately
- [ ] Switch with scores entered opens an alert dialog naming the Act on screen. Confirming switches and clears the scores; cancelling changes nothing
- [ ] Works the same for an Admin scoring on behalf of a Judge
- [ ] The Svelte changes pass the Svelte MCP `svelte-autofixer` cleanly
- [ ] `npm run verify` passes
