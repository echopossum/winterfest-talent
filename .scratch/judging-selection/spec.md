# Spec: Judging keeps the Act a Judge is looking at

Status: ready-for-agent

Vocabulary follows `CONTEXT.md`, including the new term **Just Performed** added for this spec. Relevant ADRs: `docs/adr/0003-remote-functions-and-async-svelte.md` (remote functions are thin adapters; the show module stays framework-agnostic; `await` in markup is intended) and `docs/adr/0004-act-lifecycle-one-module-show-wide-lock.md` (unchanged here: no lifecycle or locking change).

## Problem Statement

At this show, Judges usually don't score during an Act. They glance at their phone while the Act performs to see who it is, then start scoring right after it finishes. In that gap backstage marks the Act Performed and the next Act goes On Stage.

The Judging page picks the On Stage Act by default and keeps following it until the Judge taps their first score. So the phone that showed Act A during the performance silently shows Act B a few seconds after A is marked Performed. A Judge who looks down and starts tapping, assuming it is still A, scores B. The confirm dialog names the Act only in small bold text, which a Judge expecting A will tap straight through.

The result is a wrong Scorecard on B that only an Admin can delete, A not yet scored by that Judge, and (because the On Stage Act now has a Scorecard) backstage can no longer undo A's Performed.

The same happens after a phone sleeps: mobile browsers often discard the tab, and a fresh load picks the On Stage Act.

## Solution

The Judging page defaults to the Act the Judge is most likely about to score, and never swaps out an Act once it is on screen.

- The default is the **Just Performed** Act if this Judge hasn't scored it, otherwise the **On Stage** Act if they haven't scored it, otherwise nothing. The server works this out, so it is the same after a reload.
- Once an Act is on screen it stays selected until the Judge submits a Scorecard for it or picks another Act. If the default moves on, a notice offers to switch.
- When there is no default, the Judge sees that they are caught up, plus a tappable list of any earlier Acts they still haven't scored.
- The Act's status (Just Performed, On Stage or Performed) is shown in large text on the Act card and in the confirm dialog, so a glance shows which Act this is.

## User Stories

1. As a Judge, I want the Act I glanced at during its performance to still be on my screen when it finishes, so that I score the Act I just watched.
2. As a Judge, I want the page to default to the Just Performed Act when I haven't scored it, so that opening my phone right after an Act lands on the Act I am about to score.
3. As a Judge, I want the page to default to the On Stage Act once I have scored the Just Performed Act, so that I can follow along with the next performance.
4. As a Judge, I want an Act that is on my screen to stay selected until I submit or pick another, so that the screen never changes under me while I'm about to tap scores.
5. As a Judge, I want the default to survive my phone sleeping and the page reloading, so that unlocking my phone doesn't land me on the wrong Act.
6. As a Judge, I want a notice when there is a different Act I'm now expected to score, naming that Act, so that I know without the screen changing on its own.
7. As a Judge, I want to tap the notice to switch to that Act, so that moving on is one tap.
8. As a Judge, I want to be asked before switching discards scores I've entered, so that I don't lose my work by accident.
9. As a Judge, I want no notice merely because a new Act went On Stage while I'm scoring the Just Performed Act, so that I'm not nagged during the normal flow.
10. As a Judge, I want a notice if another Act becomes Just Performed while I'm still on the previous one, so that I notice that I've fallen behind.
11. As a Judge, I want a notice pointing at the Just Performed Act when I've picked an older Act and the Just Performed Act is unscored, so that I don't miss the Act that just finished.
12. As a Judge, I want to see "You're caught up" when neither the Just Performed nor the On Stage Act is waiting for me, so that I know there is nothing I'm expected to score right now.
13. As a Judge, I want the caught-up message to list each earlier Act I haven't scored, so that I know what I've missed.
14. As a Judge, I want to tap an Act in that list to start scoring it, so that catching up is one tap.
15. As a Judge, I want the page to pick the next default automatically when nothing is on my screen, so that a new Just Performed or On Stage Act appears without me doing anything.
16. As a Judge, I want the Act list ordered Just Performed, then On Stage, then older Performed Acts newest first, so that the Act I'm expected to score is always at the top.
17. As a Judge, I want the Just Performed and On Stage Acts labelled in the Act list, so that I can tell them apart.
18. As a Judge, I want the Act card to show the Act's status in large text, so that a glance tells me whether this is the Act that just finished or the one on stage now.
19. As a Judge, I want the confirm dialog to show the Act's status and name in large text, so that I get one last clear look before committing a Scorecard I can't change.
20. As a Judge, I want Acts I've already scored left out of the list, the notice and the caught-up list, so that I only see work I still have to do (as today).
21. As a Judge, I want an Act that was Withdrawn never to be Just Performed or my default, so that I'm not sent to score an Act that has left the show.
22. As a Judge, I want backstage undoing a Just Performed Act's Performed to make the previous Act Just Performed again, so that my default follows what actually happened on stage.
23. As a Judge, I want an Act I'm scoring to stay on screen even if a refresh no longer lists it, so that what I've entered doesn't vanish (as today).
24. As an Admin scoring on behalf of a Judge, I want the same default, notice, caught-up message and unscored list worked out from that Judge's Scorecards, so that I can see what that Judge is missing.
25. As an Admin, I want changing the Judge I'm scoring for to reset the selection and any entered scores, so that nothing carries over between Judges (as today).
26. As a Judge, I want the default and the notice to follow the show within a few seconds, so that they reflect backstage marking an Act Performed.
27. As backstage staff, I want marking an Act Performed to need nothing extra from me, so that the show runs as it does today.

## Implementation Decisions

1. **Just Performed (server).** The Just Performed Act is the Act with status Performed and the latest performed time, breaking ties by the higher Stage Number (the same order the Performed list already uses). It is the same for every Judge. Withdrawn Acts are never Just Performed, since their status is not Performed. Undo Performed clears the performed time, so the previous Act becomes Just Performed again with no special handling. A Withdrawn Act an Admin restores to Performed keeps its original performed time, so it is Just Performed again only if that time is still the latest.

2. **The scorable list changes shape (server).** `listScorableActs` keeps its signature (actor, db, optional chosen Judge) and its rules for which Acts appear: the On Stage Act and Performed Acts that this Judge has no Scorecard for, no Withdrawn Acts, and no Media Link. Its result becomes `{ acts, defaultActId }`:
   - Each Act carries a `status` of `justPerformed`, `onStage` or `performed`, which replaces today's `onStage` true/false flag. An Act the Judge has scored is not listed, so `justPerformed` appears only when the Just Performed Act is unscored by this Judge.
   - The order is the Just Performed Act, then the On Stage Act, then the other Performed Acts by most recent performance.
   - `defaultActId` is the Just Performed Act if listed, otherwise the On Stage Act if listed, otherwise null.
   The `getScorableActs` remote query passes this through unchanged. It still polls every 3 seconds, and `submitScorecard` still refreshes it.

3. **Selection is a pure client module.** A new framework-free module next to the Judging page turns inputs into what the page shows. The page holds state and renders the module's output, with no selection rules of its own.
   - **Inputs:** the scorable list (`acts`, `defaultActId`), the id of the Act on screen (or none), and the last-seen copy of that Act (so it stays shown after a refresh drops it, as today).
   - **Outputs:** the Act on screen, or none; the switch notice, or none (the Act it points to and whether it is Just Performed or On Stage); whether the Judge is caught up; the unscored list for the caught-up message; and the options for the Act list.
   - **Rules:**
     - If no Act is on screen and `defaultActId` is set, the default goes on screen.
     - If an Act is on screen it stays, whatever the default does, until the Judge submits or picks another.
     - The notice appears only when `defaultActId` is set and differs from the Act on screen.
     - The Judge is caught up when nothing is on screen and `defaultActId` is null.
     - The unscored list is every listed Act. When caught up there is no Just Performed or On Stage Act in the list, so it is exactly the earlier Performed Acts.

   The page uses the module's outputs as follows:
   - **Fixing the selection:** an Act is fixed as soon as it is on screen, instead of on the Judge's first score tap.
   - **After submitting:** the page clears the Act on screen, so the next default takes over.
   - **Changing the "Scoring for" Judge:** clears the Act on screen, the last-seen copy and the entered scores, as today.

4. **Switch notice (UI).** The notice names the Act by its Act title and says why: "#74 … just performed" for a Just Performed Act, or "#74 … is On Stage" for an On Stage Act. It has a Switch button. The notice stays up while the Judge enters scores. If any score is entered, Switch first asks "Discard the scores you've entered for <Act title>?" in an alert dialog. Confirming switches and clears the scores; cancelling keeps everything.

5. **Caught-up message (UI).** "You're caught up. The next Act appears here when it goes On Stage." This replaces today's "There are no Acts to score right now" message. If the unscored list is not empty, it adds "You haven't scored N earlier Acts:" followed by each Act title as a button that puts that Act on screen.

6. **Act list and status (UI).**
   - **Act list:** keeps today's native select. Options follow the server order and are labelled "(Just Performed)" and "(On Stage)"; older Performed Acts get no label. When nothing is on screen, the list shows a disabled "Choose an Act" placeholder.
   - **Act card:** shows the status in large text above the Act title: "Just Performed", "On Stage" or "Performed".
   - **Confirm dialog:** shows the status, then the Act title, in large text above the score table.
   - **Shared labels:** the status labels sit beside the selection module so the Act list, the card and the dialog all use the same words.

7. **Admins scoring on behalf.** No server change is needed beyond decision 2: the default and the list are already worked out for the chosen Judge. While no Judge is chosen, the page shows its existing prompt and nothing else.

8. **Nothing else changes.** The server rules for which Acts can be scored (`submitScorecard`), the lifecycle moves and their Scorecard guards, the locks, and the schema stay as they are. No dependency changes (the dependency freeze starts January 15, 2027).

## Testing Decisions

Good tests here exercise behaviour through a module's public interface (what a Judge would see given a show state) and never its internals. They should still pass if the query or the module's internal structure is rewritten.

**Seam 1, server: `listScorableActs`** in the existing `scorecards.test.ts`, against the real test database (Docker), with the existing factories (`anActInState` with `at:` times). Prior art: the current "lists the On Stage Act first, then Performed Acts by most recent performance" test and its neighbours, which that test is rewritten into. Cover:
- the order Just Performed, On Stage, older Performed, and each Act's status
- `defaultActId` in each case: Just Performed unscored; Just Performed scored with On Stage unscored; both scored (null) with older unscored Acts still listed; nothing On Stage (a break)
- Just Performed is show-wide: one Judge scoring it does not change it for another Judge
- Undo Performed on the Just Performed Act makes the previous Act Just Performed
- withdrawing the Just Performed Act makes the previous one Just Performed, and an Admin restoring it puts it back only if its performed time is still the latest
- an Admin scoring on behalf gets the default and list for the chosen Judge

**Seam 2, client: the selection module**, unit-tested with plain data (no database, no browser) in a test file beside it. Prior art: `act-display.test.ts` and `act-transitions.test.ts`. Cover:
- **Default and notice:**
  - With nothing on screen, the default goes on screen.
  - With an Act on screen, a new default produces a notice and never moves the selection (the story's main scenario: A on screen, A marked Performed, B goes On Stage, so A stays and there is no notice; then B is marked Performed, so A stays and the notice points at B).
  - No notice when the Act on screen is the default.
  - The notice's kind (Just Performed or On Stage).
- **Caught up:** caught up with and without earlier unscored Acts.
- **Refreshes:** an Act on screen that a refresh drops stays shown from the last-seen copy.
- **Act list:** the options include the on-screen Act when the list no longer does.

The Svelte page itself has no automated tests (none of the routes do). Check it by hand in the running app: Judge and Admin views, the notice, the discard confirmation, and the caught-up list. Also run it through the Svelte MCP `svelte-autofixer` until clean.

## Out of Scope

- Saving the selected Act or entered scores in the browser across reloads (dropped: the server-side default covers reloads).
- Confirming before picking a different Act from the Act list discards entered scores. Today that is silent, and this spec leaves it so; only the notice's Switch asks.
- Any change to who can score what, when an Act can be scored, lifecycle moves, Scorecard guards, or locking.
- Showing Just Performed anywhere other than Judging (backstage, Projector View, admin).
- Live push updates. Polling every 3 seconds stays.
- Automated UI or component tests.

## Further Notes

- The new glossary entry **Just Performed** is already in `CONTEXT.md`. No ADR: the change is easy to reverse and not a deep trade-off.
- The user expects a second Act to finish before a Judge has scored the previous one only rarely. The Just Performed notice for that case is a cheap safety net, not a main flow.
- Any other caller of `listScorableActs` or `getScorableActs` must be updated for the new shape. Today the only caller is the Judging page, but `permissions.test.ts` and `media-link.test.ts` also call `listScorableActs` and need their assertions updated for the new shape.
