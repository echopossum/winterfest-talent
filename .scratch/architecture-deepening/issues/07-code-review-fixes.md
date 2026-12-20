# 07: Code review fixes and browser check

**What to build:** Review the `architecture-deepening` branch (tickets 01–06) against the spec and the repo's standards, fix the findings, and record one browser check of the changed pages. Spec: `.scratch/architecture-deepening/spec.md`.

**Blocked by:** 01–06

**Status:** ready-for-agent

- [ ] The review findings are listed in this ticket (Spec / Standards) and each is fixed or explained.
- [ ] The browser check is recorded in this ticket. It covers:
  - formatted phones on My Act, the Admin Act page, the Admin Acts list and Results;
  - the formatted prefill in the Act edit form;
  - both Restore confirmations;
  - Backstage, Check-In, the Projector View and Judging behaving as before.
- [ ] `npm run verify` passes

## Review findings (code review of `main...architecture-deepening`, tickets 01–06)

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
