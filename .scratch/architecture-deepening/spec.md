# Spec: Deepen the stage, the Act transitions and the Act views

Status: ready-for-agent

Vocabulary follows `CONTEXT.md`. This spec updated two of its entries: **Media Link** (who may see one) and **Results** (Contact Details for every Act). Architecture terms (module, interface, depth, seam, leverage, locality) follow the codebase-design vocabulary. Relevant ADRs:

- `docs/adr/0003-remote-functions-and-async-svelte.md`: remote functions are thin adapters over the show module.
- `docs/adr/0004-act-lifecycle-one-module-show-wide-lock.md`: every Act status change goes through `moveAct` under the show-wide lifecycle lock.
- `docs/adr/0005-scorecard-writes-share-the-categories-lock.md`.

This spec deepens those decisions and contradicts none of them.

It comes from an architecture review (December 2026) of the most-changed part of the codebase, the show module, followed by a grilling session that settled every decision below.

## Problem Statement

Three show-day concepts are each spread across several modules. That makes them easy to get subtly wrong, and every new feature has to rediscover them before registration opens on January 15 and before show day.

1. **Where each Act stands relative to the stage has no single home.**
   - Just Performed, a glossary term the Judging feature depends on, is worked out only inside the Judging read of scorable Acts.
   - On Stage is worked out three ways: as the head of a list in Backstage and in the Projector View, by a dedicated query in the lifecycle and in Judging, and by a status-plus-head check when a Scorecard is submitted.
   - Backstage hand-copies the "most recent performance first" ordering that Judging also defines.
   - The Running Order query is exported as a query fragment that several modules build on.
2. **The Act transitions table is shallow where it matters most.**
   - The pure planner decides whether a move is allowed from a state. But the list of moves that need Scorecard facts is written again in the lifecycle module, apart from the switch that turns those facts into refusals. A new guarded move means editing both, and the planner's tests pass whatever the fact loader chooses to load.
   - The Admin Act page works out for itself what Restore will do ("returns to Performed" or "returns to Registered"), restating a rule that belongs to the table.
3. **What each audience may see of an Act is decided in many places.**
   - Only Staff and Judges get their Act data through an allowlist.
   - The Projector View narrows its own column selection and formats the "first name and last initial" rule inline.
   - The Media Links list builds its own mapping.
   - Results applies its own Contact Details rule.
   - Admins get the raw database row, including the owning account's id, which no page uses.
   - Phone formatting happens in three different places, one of them inside a remote function, which breaks ADR 0003's thin adapters. The Admin Acts list shows phones as raw digits because nobody formats them there.
   - A code comment calls Media Links Admin-only, but Staff see them on the Media Links list.

Also, Results shows Contact Details only for the top 5 Acts. If a Finalist doesn't respond in time, the show's team has to look elsewhere to reach the next-best Act. Admins can already see every Act's Contact Details on the Admin Acts list, so the top-5 rule protects nothing.

## Solution

Three deeper modules, built in order, each with a small interface and the rules behind it:

- **The stage.** One read returns the On Stage Act, the rest of the Running Order, the Just Performed Act, and the Performed Acts, most recent first. Check-In, Backstage, the Projector View, Judging, the lifecycle's Scorecard guard and Scorecard submission all read it. Nothing else knows how the queue or performance order is worked out.
- **The transitions table owns its guards.** Each row declares its own Scorecard guard: whose Scorecards it checks, and the refusal message. One planner call returns either the change to write or the refusal. The lifecycle loads exactly the fact the row asks for. The Admin view of an Act says what Restore would do, and the Admin Act page shows that.
- **Act views.** One module holds an allowlist for each audience: the Owner, Admins, show day (Staff and Judges), the Projector View, the Media Links list, and Results. Every Act that leaves the show module passes through one of them. Phone formatting and the "first name and last initial" rule move to the browser-safe display helpers, and pages format at render.

Two changes are visible. Everything else behaves exactly as it does today.

- The Admin Acts list shows phones formatted like everywhere else.
- Results shows Contact Details for every Act, not only the top 5.

## User Stories

### Show day: the stage

1. As a Judge, I want the Just Performed Act to be worked out the same way everywhere, so that my default Act always matches what Backstage just marked Performed.
2. As a Judge, I want the Act list to keep its order (Just Performed, then On Stage, then older Performed Acts, most recent first), so that the refactor changes nothing I see.
3. As a Judge, I want an Act I have already scored left out of my list, so that I only see Acts I still need to score.
4. As a Judge, I want the On Stage Act listed whether or not other Judges have scored it, so that I can score the Act in front of me.
5. As a Judge, I want Withdrawn Acts never treated as Just Performed, so that a disqualified Act doesn't become my default.
6. As a Staff member at Backstage, I want the On Stage Act, the next few Acts and the most recently Performed Acts shown as today, so that I can run the stage.
7. As a Staff member at Backstage, I want the most recently Performed list ordered exactly as Judging orders performances, so that the top of my list is the Act Judges are scoring.
8. As a Staff member at Check-In, I want the Running Order listed in queue order (when each Act joined the queue, then Stage Number), so that I call Acts in the right order.
9. As an audience member, I want the Projector View to show the On Stage Act, the next three Acts and how many more are waiting, as today, so that I know who is on next.
10. As a Staff member, I want Send to Back to move an Act to the end of the Running Order everywhere at once, so that Check-In, Backstage, the Projector View and Judging agree.
11. As a Judge, I want submitting a Scorecard for an Act that is neither On Stage nor Performed refused, so that Scorecards only land on Acts that have been on stage.
12. As a Judge, I want that check made under the same lock as lifecycle moves, so that a Scorecard can't land on an Act that was just pushed off stage.

### Show day: lifecycle moves

13. As a Staff member, I want undoing a check-in refused for an Act that has a Scorecard, with the message "This Act has already been scored, so it must stay in the Running Order.", so that a scored Act stays in the Running Order.
14. As a Staff member, I want Send to Back refused for an Act that has a Scorecard, with the same message, so that a scored Act isn't pushed off stage.
15. As a Staff member, I want undoing Performed refused while the current On Stage Act has a Scorecard, with the message "The On Stage Act has been scored; mark the On Stage Act Performed first.", so that the scored On Stage Act isn't pushed off stage.
16. As a Staff member, I want undoing Performed allowed when the On Stage Act has no Scorecard, or when nothing is On Stage, so that a mistaken Performed can be fixed.
17. As a Lead Performer or Admin, I want withdrawing a scored Act that hasn't Performed refused, with the message "This Act has been scored; mark it Performed first.", so that no Scorecard is stranded.
18. As an Admin, I want withdrawing a Performed Act allowed even when it has Scorecards, so that I can disqualify it.
19. As an Admin, I want withdrawing an already Withdrawn Act to succeed and change nothing, as today, so that a repeated click is harmless.
20. As any actor, I want a move from the wrong state refused with the same message as today, so that the refactor changes no wording.
21. As a maintainer, I want each move's Scorecard guard declared on that move's row, so that adding a guarded move means editing one place.
22. As a maintainer, I want the lifecycle to load only the Scorecard facts a move's guard declares, so that unguarded moves don't do the extra reads.

### Admin: Restore

23. As an Admin, I want the Restore confirmation to say the Act returns to Performed with its Scorecards and Stage Number when it had Performed, so that I know what will happen.
24. As an Admin, I want the Restore confirmation to say the Act returns to Registered and must check in again when it hadn't Performed, so that I know what will happen.
25. As an Admin, I want that wording driven by what the server will actually do, so that the page can't drift from the rule.

### Act views and Contact Details

26. As a Lead Performer, I want my own Act page to show my Act as today, including my Contact Details and whether it is locked, so that nothing changes for me.
27. As a Lead Performer, I want my phone shown formatted, as "(555) 123-4567", on my Act page and in my edit form, as today, so that the refactor changes nothing I see.
28. As a Lead Performer, I want my edit form to accept a formatted or unformatted phone, as today, so that saving without retyping works.
29. As an Admin, I want the Admin Acts list to show phones formatted like every other page, so that they are easy to read.
30. As an Admin, I want phone links on the Admin Acts list to dial the plain digits, so that tapping them works on a phone.
31. As an Admin, I want the Admin Act page and the Admin Acts list to show the same view of an Act, so that they never disagree.
32. As an Admin, I want the Admin view of an Act to leave out the owning account's id, which no page uses, so that the browser receives nothing it doesn't need.
33. As an Admin, I want Results to show every Act's Contact Details, so that I can reach the next-best Act if a Finalist doesn't respond in time.
34. As an Admin, I want Results' phones formatted like everywhere else, so that they are easy to read.
35. As a Staff member or Judge, I want my show-day views to keep leaving out Contact Details, the owning account and the Media Link, as the security hardening made them, so that minors' details never reach my browser.
36. As a Staff member, I want the Media Links list to keep showing Stage Number, Lead Performer, Unit, Council, Media Link and when it changed, so that the audio person can fetch the media.
37. As a Staff member, I want the Media Links CSV unchanged, including its formula neutralising, so that the export stays safe to open.
38. As a Judge, I want never to see a Media Link, so that the rule recorded in `CONTEXT.md` holds.
39. As an audience member, I want the Projector View to keep showing each Act only as Stage Number, first name and last initial, and Unit, with a Unit of type Other left off, so that nothing private is shown publicly.
40. As anyone, including someone not signed in, I want the Projector View's data to carry nothing beyond those fields, so that nothing private reaches a public screen.
41. As a maintainer, I want every audience's allowed fields listed in one module, so that a column added to Acts later stays private until someone deliberately allows it.
42. As a maintainer, I want one test table asserting every audience's fields, so that a leak fails one obvious test.
43. As a maintainer, I want remote functions to return what the show module gives them without reshaping it, so that ADR 0003 holds again.
44. As a maintainer, I want phone formatting and the "first name and last initial" rule in the browser-safe display helpers, tested without Docker, so that they read the same on every page.

## Implementation Decisions

### The stage (do first; the other two build on it)

- **New module: the stage.** It is named after what it reads and is not a new glossary term, since On Stage, Running Order, Just Performed and Performed already exist.
- **Interface.** One read takes the database or the caller's transaction and returns a snapshot of raw Act rows, without Performers or view shaping:
  - the On Stage Act (or none);
  - the rest of the Running Order, in queue order;
  - the Just Performed Act (or none);
  - every Performed Act, most recent first.
  
  At about 100 Acts, reading everything at once costs nothing. Taking the caller's transaction keeps the read inside the lifecycle lock where callers need it (ADR 0004).
- **Behind the interface:**
  - the Running Order condition and queue order (when the Act joined the queue, then Stage Number);
  - "most recent performance first" (performed time descending, ties broken by the higher Stage Number);
  - Just Performed as the newest Performed Act, ignoring Withdrawn Acts.

  The Running Order query fragment and the On Stage query become private to this module.
- **Callers:**
  - Check-In's Running Order listing.
  - Backstage: On Stage, next Acts, recently Performed.
  - The Projector View: On Stage and the Running Order.
  - Judging's scorable Acts: all four parts.
  - The lifecycle's On Stage guard (for undoing Performed).
  - Scorecard submission's "On Stage or Performed" check.

  Each caller still does its own filtering, such as "not yet scored by this Judge" or limiting how many to show.
- **Unchanged.** The Judging read keeps putting together its Act list, its status labels and its default Act. Only the stage facts it uses come from the new module.
- **No behaviour change.** Restoring a Withdrawn Performed Act keeps its original performed time, so it takes back its place in performance order. The team judged that scenario unlikely, so `CONTEXT.md` is not changed for it.

### The transitions table owns its guards (after the stage)

- **Rows declare their Scorecard guard.** Each row in the transitions table may declare one. A guard says whose Scorecards it checks: **this Act** (undo check-in, Send to Back, withdraw) or **the On Stage Act** (undo Performed, which only counts an On Stage Act other than the one being moved). It also gives the refusal message, and the states it applies from where that matters: withdraw's guard applies only from Registered or Checked In.
- **Planner interface.** The planner takes the move, the Act (its status and performed time), the time, and the Scorecard facts. It returns either the change to write (possibly empty, for a no-op) or a refusal message. Wrong-state refusals and Scorecard refusals come back the same way, and both still surface as `invalid_act_state` with today's exact wording. The separate refusal switch and the always-present facts shape are removed.
- **The lifecycle.** `moveAct` stays the only writer of an Act's status, and its lock and transaction are unchanged. It reads the row's guard declaration, loads only that fact (whether this Act has a Scorecard, or whether the stage's On Stage Act has one), then calls the planner and applies the result. The hard-coded list of guarded moves is removed.
- **Restore outcome.** The Admin view of an Act carries what Restore would return a Withdrawn Act to: Performed or Registered. It is worked out from the restore row of the table, and is absent for an Act that isn't Withdrawn. The Admin Act page's Restore confirmation reads it instead of checking the performed time itself.
- **Out for now.** No general "available moves" for the UI. The page keeps choosing which buttons to show by status until there's a second consumer.

### Act views (after the stage; can run alongside the transitions work)

- **New module: Act views.** One allowlist mapper per audience, each listing exactly the fields that audience may see, the way the show-day view already does. Every operation that returns an Act or Act-derived rows returns one of these.
  - **Owner:** the Lead Performer's own Act, including Contact Details, and why it is locked (if it is).
  - **Admin:** every Act field except the owning account's id, plus Performers, plus the Restore outcome. The Admin Acts list and the single Admin Act read both return it, and the two current Admin single-Act reads merge into one operation.
  - **Show day (Staff and Judges):** today's show-day allowlist, moved here unchanged. It has no Contact Details, owning account or Media Link. The Judging scorable-Act shape builds on it.
  - **Projector:** Stage Number, the "first name and last initial" name, and the Unit label (none for type Other). The Projector View loads its rows from the stage and maps them. It no longer narrows its own column selection, so the mapper and its return type are the safety net.
  - **Media Links:** today's row: Act id, Stage Number, Lead Performer, Unit or "Other", Council, Media Link, and when it changed.
  - **Results:** the ranking fields plus Contact Details for **every** Act. Ranking, ties and the shortfall flags stay in the Results module. The top-5 restriction on Contact Details is removed.
- **Display helpers.** Phone formatting moves from the server's Act details module to the browser-safe display helpers, next to the Lead Performer name and Unit helpers. A new helper gives the "first name and last initial" name. Pages format phones at render, and the edit form prefills a formatted phone. The server always sends raw digits. Phone normalising and parsing on input stay where they are.
- **Thin remote functions again.** The Results remote function stops reshaping phones. The Owner and Admin reads stop pre-formatting them.
- **Comment fix.** The comment on the show-day view that calls Media Links Admin-only is corrected to match `CONTEXT.md`: Staff and Admins see Media Links, on the Media Links list only, and Judges never do.
- **Small exports.** Exports that no longer have a caller outside the module are dropped from the show module's public exports.

## Testing Decisions

- **What makes a good test.** Exercise public behaviour only: call a show-module operation as a given actor against a real Postgres database, reaching each state through real moves (the existing factories), and assert what comes back. Don't assert on internal helpers, query shapes, or which reads happened. The new stage module and the Act views mappers are tested *through* the operations that use them, not directly.
- **Seam 1: the show module's public operations (Postgres in Testcontainers).** This is the main seam.
  - The existing tests are the safety net that shows nothing changed: Backstage, Check-In, the Projector View, Judging's scorable Acts and Scorecards, the lifecycle, Admin Acts, the Owner's Act, Media Links, Results and permissions.
  - They must pass with at most mechanical updates: renamed or merged operations, the owning account's id gone from the Admin view, raw rather than formatted phones from the Owner and Admin reads.
  - New or changed tests here:
    - Results returns Contact Details for every Act. This rewrites the existing "only the top 5" test.
    - The Admin view carries the right Restore outcome for a Withdrawn Act that had Performed and for one that hadn't, and none for an Act that isn't Withdrawn.
    - Backstage's most recently Performed list and Judging's Just Performed agree after a sequence of moves, including undoing Performed and withdrawing the newest Performed Act.
- **The Contact Details test becomes one table.** For every operation that returns an Act (Owner, Admin list and single read, Check-In, Backstage, Judging, Projector View, Media Links, Results), it asserts the exact set of fields per audience, with Contact Details, the owning account and the Media Link present only where allowed. Prior art: the existing per-view field-set tests, and the table-driven permissions test.
- **Seam 2: the pure transitions planner (no Docker).** Every refusal is tested here, given facts:
  - wrong-state refusals for each move;
  - each Scorecard guard refusing and allowing, including undo Performed with no On Stage Act and with the moved Act itself being On Stage;
  - withdraw from Performed with Scorecards allowed, and withdraw of a Withdrawn Act as a no-op.

  Also tested here: the restore row's outcome, and that only guarded moves ask for facts. Prior art: the existing transitions table tests.
- **Seam 3: the display helpers (no Docker).** Phone formatting (moved from the registration tests) and the "first name and last initial" helper, including trimming and capitalising the initial. Prior art: the existing display helper tests.
- **No test seam for the UI changes.** Formatting at render, the formatted prefill and the Restore confirmation reading the server's outcome are checked by the Svelte autofixer, type checks, and one browser check recorded in the final code-review ticket, as in earlier specs.
- **Verification.** `npm run verify` passes for every ticket.

## Out of Scope

- The other candidates from the architecture review: one Act search path (removing the unused server-side search or the duplicated client search text); shared Scorecard rules between the Judging page and the server; deciding Scoring on Behalf on the server instead of from the viewer's role.
- Changing how the Judging page picks its default Act in the browser.
- A general list of available moves for the UI.
- The tests that hold the lifecycle and Categories locks directly to prove serialisation.
- Any change to who may make a move, to lock order, or to the lifecycle and Categories locks (ADRs 0004, 0005).
- Any dependency change (the dependency freeze starts January 15).

## Further Notes

- **Order.** The stage first. Then the transitions work and the Act views work can run in parallel. The Results Contact Details change is its own ticket inside the Act views work, since it is the one deliberate behaviour change. A final code-review ticket closes the spec, as with earlier specs.
- **Timing.** Land before registration opens on January 15, 2027. No packages change, so the dependency freeze doesn't apply.
- **`CONTEXT.md` changes, already made during grilling:**
  - Media Link: Staff and Admins can see Media Links, on the Media Links list only; Judges never do.
  - Results: shows every Act's Contact Details, so the next-best Act can be reached if a Finalist doesn't respond in time.
- **History.** The original talent-show spec (story 81) limited Results' Contact Details to the top 5. This spec reverses that on purpose, for the reason above.
