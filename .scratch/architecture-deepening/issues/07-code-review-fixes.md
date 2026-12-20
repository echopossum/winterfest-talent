# 07: Code review fixes and browser check

**What to build:** Review the `architecture-deepening` branch (tickets 01–06) against the spec and the repo's standards, fix the findings, and record one browser check of the changed pages. Spec: `.scratch/architecture-deepening/spec.md`.

**Blocked by:** 01–06

**Status:** resolved

- [x] The review findings are listed in this ticket (Spec / Standards) and each is fixed or explained.
- [x] The browser check is recorded in this ticket. It covers:
  - formatted phones on My Act, the Admin Act page, the Admin Acts list and Results;
  - the formatted prefill in the Act edit form;
  - both Restore confirmations;
  - Backstage, Check-In, the Projector View and Judging behaving as before.
- [x] `npm run verify` passes

## Review findings (code review of `main...architecture-deepening`, tickets 01–06)

## Fixes

- **S1:** `Stage.runningOrder` is the whole Running Order, On Stage first; `onStage` is still given separately. Check-In and the Projector View read it directly. New `stage.test.ts`.
- **S2:** `moveAct`, `editAct` and `editMyAct` return nothing (every caller ignored the row); `registerAct` returns the Owner view. Tests read an Act back with a new `actNow` factory.
- **S3 and P2:** facts are keyed by the guard's `checks` (`{ thisAct?, onStageAct? }`). `planMove` reads `facts[checks]` and throws when a guarded move is planned without its fact. The lifecycle loads facts through a record keyed by `checks`, so there is no second switch. Planner tests cover the throw.
- **S4:** one `alreadyScored` constant. **S5:** `RestoreOutcome` type. **S6:** the restore row declares `restoresTo`, used by both `change` and `restoreOutcome`. **S7:** `act-queries.ts` no longer re-exports `Act`; importers use `act-views.ts`.
- **P1:** the "other than the Act being moved" filter is removed and the guard's doc says why (a Performed Act can't be On Stage).
- **P3:** Results placeholder is "Stage Number, performer name, or contact details"; the Contact column's filter text includes the raw digits (`contactSearchText`, tested).

## Browser check

2026-12-20, dev server (`vite dev`) against a throwaway Postgres container, Chrome driven with claude-in-chrome in a new tab. One account only (the initial Admin), so one Act. Seen:

- My Act (`/`): phone "(555) 123-4567". Act edit form: phone prefilled "(555) 123-4567".
- Admin Acts list (expanded row): "(555) 123-4567", link `tel:5551234567`. Admin Act page: "(555) 123-4567".
- Results: phone formatted; placeholder updated; typing `5551234567` still shows the row.
- Both Restore confirmations: "Restoring returns this Act to Registered with Stage Number #1. It will need to check in again." (never Performed) and "This Act had Performed. Restoring returns it to Performed with its Scorecards and Stage Number #1." (after check in, Mark Performed, withdraw).
- Check-In (check in; Running Order position 1 On Stage), Projector View (On Stage #1 "Sam S.", Post 224), Backstage (On Stage, Mark Performed moved it to Recently Performed) all behaved as expected.
- Not exercised: Judging's Act list (the page loads but an Admin must choose a Judge, and none existed), Send to Back, Undo, Contact Details for more than one Act.
- **Found, not fixed (outside this ticket, present on `main` too):** on the Admin Act page the `AlertDialog.Trigger` button has no `type`, so inside the `<form>` it submits the form directly. Clicking "Withdraw this Act" or "Restore Act" acts at once and the confirmation never shows. To read the dialogs I blocked the form's submit event from the page. Probably affects every ConfirmDialog inside a form; worth a ticket.

### Standards

- **S1 (hard, CONTEXT.md):** `Stage.runningOrder` in `stage.ts` excludes the On Stage Act, but the glossary defines On Stage as the top of the Running Order. `check-in.ts` and `projector-view.ts` both rejoin `head ? [head, ...runningOrder] : []`. Fix: `runningOrder` is the whole Running Order (On Stage first), with `onStage` still given separately; callers that want the Acts after On Stage slice it.
- **S2 (hard):** the `act-views.ts` header says every operation returning an Act returns a view, but `moveAct`, `registerAct`, `editAct`, `editMyAct` (and any other exported show-module operation) still return the raw `Act` row. Fix: make exported operations return a view or nothing (whatever their callers actually use), so the claim holds; if one genuinely can't, narrow the comment and say why here.
- **S3 (smell, Repeated Switches):** the `checks` kind (`'thisAct' | 'onStageAct'`) is switched on in both `loadScorecardFact` and `planMove`. Fix together with P2.
- **S4 (smell, Duplicated Code):** the "This Act has already been scored, so it must stay in the Running Order." message is written twice in `act-transitions.ts`. Share one constant.
- **S5 (smell, Primitive Obsession):** `'performed' | 'registered' | null` is spelled out in `restoreOutcome` and in `AdminActView`. Name the type once.
- **S6 (smell, Feature Envy):** `restoreOutcome` runs `transitions.restore.change(new Date(), …)` just to read `.status`. Have the restore row declare its target from the Act, so both `change` and `restoreOutcome` use that one declaration.
- **S7 (smell, Middle Man):** `act-queries.ts` re-exports `Act` from `act-views.ts`. Import it directly.

### Spec

- **P1 (partial):** undo Performed's "On Stage Act other than the one being moved" is filtered in `moveAct`, not declared on the row, and has no planner test. A Performed Act can't be On Stage, so the filter is dead code. Fix: remove it, and say why in the guard's doc. Keep the existing lifecycle tests.
- **P2 (wrong):** `planMove(..., facts = {})` treats a missing fact as "not scored", so a guarded move planned without its fact is allowed. That is the weakness the Problem Statement names. Fix: the planner requires the fact its row's guard declares (keyed by `checks`), and the planner tests cover that.
- **P3 (wrong):** the Results filter placeholder still says "Stage Number or performer name", though search also matches Contact Details. Update the placeholder. Also make a raw-digit phone search match.
