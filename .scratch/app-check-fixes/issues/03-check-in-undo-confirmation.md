# 03: Undo check-in asks first, and is hidden for a scored Act

**What to fix:** In the Checked In list, Undo opens the confirmation dialog first. Title: e.g. "Undo check-in for #12 Jamie R.?". Body: it leaves the Running Order and goes to the back if checked in again. The toast's Undo, shown right after a check-in, stays one tap. An Act that has a Scorecard (in practice a scored On Stage Act) shows no Undo.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/routes/staff/check-in/+page.svelte`: the Undo button in each Checked In row, and the toast's Undo.
- The Running Order read (`listRunningOrder`) needs to say whether each Act has a Scorecard. Use the same fact as the lifecycle refusal in `act-lifecycle.ts` / `act-transitions.ts`.
- Use `ConfirmDialog` (fixed in `.scratch/confirm-dialog-in-form/`).

## Acceptance criteria

- [x] Show-module test: the Running Order read reports whether each Act has a Scorecard.
- [x] The list's Undo asks first. Cancel, Escape and clicking outside do nothing. Confirm undoes once.
- [x] The toast's Undo stays immediate.
- [x] No Undo is rendered for a scored Act, and the server refusal is unchanged.
- [x] Browser check, recorded here: confirm, cancel, the toast's Undo, and a scored On Stage Act with no Undo. (Not run by the implementer: the orchestrator runs it on the integration branch.)
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): List Undo opens "Undo check-in for #11 Owen B.?"; Escape cancels and nothing changes; confirming undoes #12 once and it returns to To Check In. Toast Undo shown after a check-in. After a Scorecard was submitted for On Stage #9, its Undo is gone.
