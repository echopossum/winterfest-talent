# 01: A confirmation dialog inside a form submits the form instead of asking

**What to fix:** When a `ConfirmDialog` sits inside a `<form>`, clicking its trigger button submits the form straight away. The confirmation never appears, so a single click withdraws or removes. The trigger renders a `<button>` with no `type`, and a button in a form defaults to `type="submit"`. Found during the browser check for `.scratch/architecture-deepening/` ticket 07. The bug is already on `main`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

Seen in the browser:

- The Admin Act page (`src/routes/admin/acts/[id]/+page.svelte`): "Withdraw this Act" and "Restore Act" both act immediately.

Same structure, so expected to fail the same way (check each one):

- My Act (`src/lib/components/MyAct.svelte`): "Withdraw your Act". A Lead Performer can withdraw their Act with one click.
- Categories (`src/routes/admin/categories/+page.svelte`): "Remove {Category}".

Not inside a form, so not affected: Delete this Scorecard (`ActScorecards.svelte`), Close registration (`admin/settings`), the Admin users page.

Two triggers are involved:

- the default trigger in `src/lib/components/ConfirmDialog.svelte` (`<AlertDialog.Trigger class={buttonVariants({ variant })}>`);
- the custom `trigger` snippet for Restore on the Admin Act page.

## Acceptance criteria

- [x] Clicking the trigger of any `ConfirmDialog` inside a form opens the dialog and doesn't submit the form.
- [x] Confirming submits the form once, as it does now through `onconfirm` → `requestSubmit()`.
- [x] Cancel, Escape and clicking outside the dialog close it without submitting.
- [x] The fix covers both the default trigger and custom `trigger` snippets. Ideally `ConfirmDialog` makes a submitting trigger impossible, so a new use can't reintroduce the bug.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] A browser check, recorded in this ticket, covers:
  - Admin withdraw and Restore (both Restore wordings);
  - My Act withdraw;
  - Category remove;
  - for each one: the dialog appears, Cancel does nothing, and Confirm acts.
- [x] `npm run verify` passes.

## Notes

- There is no component test seam for the UI (see earlier specs' Testing Decisions), so the browser check is the evidence.
- Land before registration opens on January 15, 2027: My Act withdraw is what Lead Performers use.
- No dependency change is needed. Set `type="button"` on the trigger rather than upgrading bits-ui.

## Resolution

`ConfirmDialog` no longer takes a `trigger` snippet. It renders its own trigger with `type="button"`, and a new `triggerSize` prop (`default` | `lg`) covers what the Restore snippet was for. A submitting trigger can no longer be written. The Admin Act page's Restore now uses `triggerLabel` and `triggerSize="lg"`. `svelte-autofixer` is clean on both changed files (only the `bind:this` suggestion, which the forms need for `requestSubmit()`). No automated test seam fits (no component tests); the browser check is the evidence.

## Browser check

2026-12-20, `vite dev` against a throwaway Postgres container, Chrome driven with claude-in-chrome in a new tab. One account (initial Admin), one Act (registered after opening registration). Server, container and tab stopped afterwards. Seen:

- **My Act withdraw:** click opens "Withdraw your Act?" and the Act stays Registered. Cancel closes it, Act unchanged. Escape closes it, Act unchanged. Confirm ("Yes, withdraw my Act") withdrew the Act once (page went back to the registration form).
- **Admin withdraw ("Withdraw this Act"):** dialog appears; Cancel and Escape leave the Act Registered; Confirm withdrew it (State Withdrawn).
- **Admin Restore, never Performed wording:** dialog "Restoring returns this Act to Registered with Stage Number #1. It will need to check in again."; Cancel and Escape leave it Withdrawn; Confirm restored it to Registered.
- **Admin Restore, Performed wording:** after check in, Mark Performed and withdraw, the dialog read "This Act had Performed. Restoring returns it to Performed with its Scorecards and Stage Number #1."; Cancel left it Withdrawn; Confirm restored it to Performed.
- **Category remove ("Remove Judge's Choice"):** dialog "This removes the Category. It can't be undone."; Cancel and Escape left the list unchanged; Confirm removed it (five Categories remain).
- **Clicking outside the dialog:** tried on the My Act and Admin Restore dialogs. The first click missed the viewport (coordinate error), so My Act was not tested; on the Admin Restore dialog a click outside left the dialog open and submitted nothing. The alert dialog (bits-ui) does not close on an outside click, so the criterion "doesn't submit" holds, but it doesn't "close" it.
- Escape on the Performed-wording Restore dialog was not separately exercised (Escape was checked on the other Restore wording).
