# Spec: Deepen the Act lifecycle

Status: resolved

Vocabulary follows `CONTEXT.md`. Relevant ADRs: `docs/adr/0001-one-show-per-deployment.md`, `docs/adr/0003-remote-functions-and-async-svelte.md`. This spec introduces ADR 0004 (see Implementation Decisions).

## Problem Statement

The rules for moving an Act between Registered, Checked In, Performed and Withdrawn are scattered across the show module and written three different ways: a guarded status update shared by check-in and backstage, a locked owner-checked update for withdrawing, and raw updates for restoring and for account deletion. The "not Withdrawn" definition is repeated inline in about six places.

Because nothing owns the lifecycle, the rules disagree and some moves are unguarded:

- An Admin can withdraw a Performed Act (dropping it from Results), while deleting an account deliberately keeps a Performed Act in Results. Nobody decided whether that difference is intended.
- Restoring a Withdrawn Act always returns it to Registered, even one that had Performed and has Scorecards. Its owner can then edit or withdraw a scored Act.
- Undoing the check-in of the On Stage Act after a Judge has scored it puts a scored Act back to Registered.
- On Stage is derived from the Running Order, so Send to Back or Undo Performed can silently push a scored Act off stage, leaving a Scorecard on an Act no Judge can score.
- Recording a Scorecard checks the Act is On Stage without any lock, so it can race with a move that changes who is On Stage.

Tests make it worse: the Act factory builds states by inserting rows directly, with timestamps that differ from production (a factory-built Performed Act has no queue time, so Undo Performed behaves differently on it), and several tests write a Withdrawn or Performed status with no matching timestamp. No test crosses a lifecycle move with Scorecards.

For the show's team this means a mistaken click at the check-in desk or backstage can leave Results wrong, with no error to tell them.

## Solution

One Act lifecycle module owns every status change. Staff, Admins and Lead Performers ask it to make a named move; it decides whether that actor may make it, whether the Act is in the right state, whether the move would break the Scorecard invariant, and which timestamps change. Moves that would leave Results inconsistent are refused with a clear message instead of silently succeeding.

The rules, from the team's point of view:

- **Invariant:** an Act with Scorecards is always On Stage, Performed, or Withdrawn. Lifecycle moves never delete Scorecards.
- An Admin may withdraw a Performed Act, as a deliberate move (for example a disqualification); it then leaves Results. Deleting an account never withdraws a Performed Act; it only detaches it from its owner, keeping it in Results.
- An Admin may not withdraw a scored Act that has not Performed; they mark it Performed first.
- Undo check-in is refused once the Act has a Scorecard.
- Send to Back is refused if the Act has a Scorecard.
- Undo Performed is refused if the current On Stage Act has a Scorecard (it would be pushed off stage).
- Restore returns an Act that had Performed to Performed, with its timestamps and Scorecards intact, so it reappears in Results. Any other Withdrawn Act is restored to Registered, with its check-in and queue times cleared, and must be checked in again. An account still cannot have two non-Withdrawn Acts.
- Moves and Scorecard recording are serialised show-wide, so who is On Stage cannot change while a Judge's Scorecard is being recorded.

## User Stories

1. As an Admin, I want to withdraw a Performed Act, so that I can disqualify an Act after it has performed.
2. As an Admin, I want a withdrawn Performed Act to leave Results, so that a disqualified Act is not ranked.
3. As an Admin, I want deleting an account to keep that account's Performed Act in Results, so that a performance that happened still counts after its owner leaves.
4. As an Admin, I want deleting an account to withdraw that account's Act when it has not Performed, so that a departed owner's Act does not appear in the Running Order.
5. As an Admin, I want to be stopped from withdrawing a scored Act that has not Performed, so that a restore can never bring back a scored Act as Registered.
6. As an Admin, I want the refusal to tell me to mark the Act Performed first, so that I know how to proceed with a mid-performance disqualification.
7. As an Admin, I want restoring a once-Performed Act to bring it back as Performed, so that undoing a mistaken disqualification restores its place in Results.
8. As an Admin, I want a restored once-Performed Act to keep its Scorecards and its performed time, so that Results and the Recently Performed list are as they were.
9. As an Admin, I want restoring an Act that never Performed to bring it back as Registered, so that it goes through check-in again rather than jumping into a Running Order that has moved on.
10. As an Admin, I want restoring to keep the Act's original Stage Number, so that the Act is still called by the number its performers know.
11. As an Admin, I want restore to be refused when the owning account already has another non-Withdrawn Act, so that one account never has two active Acts.
12. As an Admin, I want restore to be refused for an Act that is not Withdrawn, so that I cannot accidentally reset an active Act.
13. As check-in desk staff, I want to check in a Registered Act, so that it joins the back of the Running Order.
14. As check-in desk staff, I want to undo a mistaken check-in, so that an Act that has not actually arrived leaves the Running Order.
15. As check-in desk staff, I want undo check-in to be refused once a Judge has scored the Act, so that a scored Act is never returned to Registered where its owner could edit or withdraw it.
16. As check-in desk staff, I want a clear message when undo check-in is refused, so that I understand the Act has already been scored.
17. As backstage staff, I want to mark the On Stage Act Performed, so that it leaves the Running Order and the next Act comes On Stage.
18. As backstage staff, I want to Send to Back a Checked In Act that is not ready, so that the next Act can go on.
19. As backstage staff, I want Send to Back to be refused for an Act that has been scored, so that a scored Act is never pushed off stage into an unscorable state.
20. As backstage staff, I want to undo a mistaken Performed, so that the Act returns to its previous place in the Running Order.
21. As backstage staff, I want Undo Performed to return the Act to the same queue position it had, so that the order is as it was before my mistake.
22. As backstage staff, I want Undo Performed to be refused when the current On Stage Act has been scored, so that a Judge's Scorecard is never left on an Act pushed off stage.
23. As backstage staff, I want that refusal to tell me to mark the On Stage Act Performed first, so that I know how to correct the order.
24. As a Judge, I want my Scorecard for the On Stage Act to be recorded only if that Act is still On Stage at the moment it is saved, so that my score never lands on an Act that was just moved.
25. As a Judge, I want an Act I have scored to stay scorable-or-Performed, so that my Scorecard always counts towards Results unless an Admin withdraws the Act.
26. As a Lead Performer, I want to withdraw my own Act until it is Checked In, so that I can pull out if I can't attend.
27. As a Lead Performer, I want to be prevented from withdrawing my Act once it is Checked In, so that only an Admin can change an Act on show day.
28. As a Lead Performer, I want withdrawing an already-Withdrawn Act to change nothing, so that a repeated click is harmless.
29. As any user, I want a move made on an Act in the wrong state to fail with a clear reason, so that I know why nothing happened.
30. As any user, I want a move made by someone without the right role to be refused, so that only the right people change the show.
31. As an Admin, I want Results, audio downloads, role changes and "my Act" to all agree on what counts as not Withdrawn, so that an Act never appears active in one place and withdrawn in another.
32. As an Admin, I want simultaneous moves from the check-in desk, backstage and Judges to be applied one at a time, so that two people acting at once never produce an inconsistent show.
33. As a developer, I want one place that defines every legal move, who may make it, and which timestamps it sets or clears, so that I can change a rule once.
34. As a developer, I want test fixtures to reach Act states only through legal moves, so that tests exercise states production can actually reach.
35. As a developer, I want a lint rule that stops tests writing an Act's status directly, so that fixture drift cannot creep back.
36. As a developer, I want tests that cross every lifecycle move with Scorecards, so that the invariant is proven, not assumed.

## Implementation Decisions

- **New Act lifecycle module** inside the show module. It is a deep module: one narrow entry point over the transition table, permission checks, locking, invariant checks and timestamp rules.
- **Interface:**
  - `moveAct(actor, db, actId, move, options?)` where `move` is one of `checkIn`, `undoCheckIn`, `sendToBack`, `markPerformed`, `undoPerformed`, `withdraw`, `restore`. It always returns the moved Act (with Performers, as the current move functions do). `options.now` overrides the clock; it exists for tests only and is never exposed through remote functions.
  - `notWithdrawn`: the single SQL predicate for "not Withdrawn", used by every query that needs it.
  - `bulkWithdrawForAccount`: used by account deletion inside its own transaction; withdraws the account's non-Withdrawn, non-Performed Acts using the same timestamp rules. Account deletion still detaches all of the account's Acts itself.
  - A lock helper that recording a Scorecard calls.
- **Transition table** (pure, in-process data): for each move, the from-states, the to-state, who may make it, and which timestamps are set, kept, or cleared.
  - `checkIn`: Registered → Checked In; staff. Sets check-in and queue times.
  - `undoCheckIn`: Checked In → Registered; staff. Clears check-in and queue times. Refused if the Act has any Scorecard.
  - `sendToBack`: Checked In → Checked In; staff. Resets queue time. Refused if the Act has any Scorecard.
  - `markPerformed`: Checked In → Performed; staff. Sets performed time; keeps queue time (Undo Performed depends on it).
  - `undoPerformed`: Performed → Checked In; staff. Clears performed time; keeps queue time. Refused if the current On Stage Act has any Scorecard and is not this Act.
  - `withdraw`: Registered, Checked In or Performed → Withdrawn. The owning Lead Performer only while Registered and the existing owner rules allow it; an Admin from any of those states. Sets withdrawn time; keeps the other timestamps. Refused if the Act has a Scorecard and has not Performed. Withdrawing a Withdrawn Act is a no-op that returns the Act.
  - `restore`: Withdrawn → Performed if it has a performed time (keeping check-in, queue and performed times), else Withdrawn → Registered (clearing check-in, queue and performed times); Admin. Clears withdrawn time. The existing "one non-Withdrawn Act per owner" index still applies and its violation maps to the existing `already_has_act` error.
- **Permissions** go through the existing role-area checks; owner rules reuse the existing owner change block. Direct role comparisons stay lint-banned.
- **Locking:** every move runs in a transaction holding a show-wide transaction-scoped advisory lock (same mechanism as the existing Categories lock). Recording a Scorecard takes the same lock before checking that the Act is On Stage or Performed. A row lock is not enough because On Stage is derived from every Checked In Act's queue time. Locking order must stay consistent with the Categories lock to avoid deadlock.
- **Errors:** wrong state → `invalid_act_state` with a move-specific message (existing messages kept where they exist); Scorecard invariant → `invalid_act_state` with a message naming the Scorecard reason and, where relevant, the fix ("mark it Performed first"); wrong actor → `not_permitted`.
- **Removed:** the seven per-move exports (`checkIn`, `undoCheckIn`, `sendToBack`, `markPerformed`, `undoPerformed`, `withdrawAct`/`withdrawMyAct`, `restoreAct`) and the shared guarded-update helper; the raw status updates in restore and account deletion; the inline "not Withdrawn" checks. Withdrawing one's own Act becomes a lookup of the actor's current Act followed by `moveAct(…, 'withdraw')`. Remote functions call `moveAct` directly through the show module's index, staying thin adapters (ADR 0003).
- **Schema:** no change. The partial unique index enforcing one non-Withdrawn Act per owner stays.
- **Unchanged behaviour kept:** the Recently Performed ordering (performed time descending, Stage Number descending tiebreak); Stage Numbers are never changed or reused.
- **Docs:**
  - `CONTEXT.md`: update **Withdrawn** (Admin may withdraw a Performed Act, removing it from Results; a scored, not-yet-Performed Act can't be withdrawn; restore returns to Performed or Registered; account deletion never withdraws a Performed Act), **Checked In** (undo refused once scored), **Send to Back** and **Performed** (refused if they would push a scored Act off stage), and **Scorecard** (the invariant; lifecycle moves never delete Scorecards).
  - New ADR 0004, "Act lifecycle is owned by one module, serialised by a show-wide lock": records the Scorecard invariant, why a row lock is insufficient, and that every status change, test fixtures included, goes through `moveAct`.

## Testing Decisions

- **Seam:** one seam, `moveAct`, reached the way callers reach it (through the show module's index), plus the existing Scorecard recording function for the invariant and race tests. No new seams below that. The transition table is additionally tested as pure data.
- A good test asserts observable behaviour: the Act's resulting status and timestamps, Results, the Running Order and On Stage Act, the error code and message. It does not assert on lock calls, internal helpers, or query shape.
- **Pure table tests:** every move's from-states, to-state, permitted actors, and timestamp effects; every move/state pair not in the table is rejected.
- **Database tests (Postgres in Docker, as today):**
  - Every legal move succeeds from each of its from-states for each permitted actor, and is refused for each other actor and state.
  - Scorecard crossings: undo check-in, Send to Back, Undo Performed (with a scored On Stage Act) and withdrawing a scored not-yet-Performed Act are all refused; withdrawing and restoring a scored Performed Act round-trips it out of and back into Results with Scorecards intact.
  - Restore of a once-Checked-In Act lands on Registered with check-in and queue times cleared; restore with a second active Act is refused with `already_has_act`.
  - Undo Performed returns the Act to its previous Running Order position.
  - Account deletion withdraws non-Performed Acts, keeps Performed ones in Results, and detaches all.
  - Every query using `notWithdrawn` agrees (Results, audio downloads, role-change warning, current Act).
  - Concurrency: a Scorecard recorded concurrently with a move that changes the On Stage Act either lands on an On Stage/Performed Act or is refused, never on a demoted Act.
- **Fixtures:** the Act factory inserts a Registered Act and then reaches the requested state by real moves through `moveAct` (as a staff or Admin actor the factory creates), using `now` where ordering or ties matter. The test that relies on tied queue times builds them via `now`. All raw status writes in tests are rewritten as moves, and an ESLint rule bans writing `status` through a direct update of Acts in test files. The audio-downloads helper that takes a status follows the same rule.
- **Prior art:** the existing show-module test files (check-in, backstage, admin Acts, edit-and-withdraw, Scorecards, Results, account admin) and the shared test factories; the Categories lock tests for the advisory-lock pattern; the existing architecture lint rules in the ESLint config for the new test-only rule.

## Out of Scope

- Storing On Stage explicitly (it stays derived from the Running Order).
- Deleting, moving or reassigning Scorecards as part of any lifecycle move.
- Any UI change beyond surfacing the new refusal messages through the existing error display.
- Changes to who may edit an Act's details (editing is not a lifecycle move).
- Changing the Running Order's ordering rules or the Recently Performed tiebreak.

## Further Notes

- Work happens on a new branch `act-lifecycle`. Order: `CONTEXT.md` and ADR 0004 first; then the transition table test-first; then `moveAct` against Postgres; then the Scorecard lock; then migrating callers, remote functions and factories; then deleting the old helpers and raw updates. `npm run verify` before calling it done. Commit only when asked.
- Any Svelte file touched while surfacing messages goes through the Svelte MCP `svelte-autofixer`.
- Decisions were settled in a grilling session on 2026-10-23 against architecture candidate #1 ("Deepen the Act lifecycle").
