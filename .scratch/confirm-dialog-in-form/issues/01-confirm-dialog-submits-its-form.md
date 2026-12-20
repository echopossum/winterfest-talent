# 01: A confirmation dialog inside a form submits the form instead of asking

**What to fix:** When a `ConfirmDialog` sits inside a `<form>`, clicking its trigger button submits the form straight away. The confirmation never appears, so a single click withdraws or removes. The trigger renders a `<button>` with no `type`, and a button in a form defaults to `type="submit"`. Found during the browser check for `.scratch/architecture-deepening/` ticket 07. The bug is already on `main`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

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

- [ ] Clicking the trigger of any `ConfirmDialog` inside a form opens the dialog and doesn't submit the form.
- [ ] Confirming submits the form once, as it does now through `onconfirm` → `requestSubmit()`.
- [ ] Cancel, Escape and clicking outside the dialog close it without submitting.
- [ ] The fix covers both the default trigger and custom `trigger` snippets. Ideally `ConfirmDialog` makes a submitting trigger impossible, so a new use can't reintroduce the bug.
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] A browser check, recorded in this ticket, covers:
  - Admin withdraw and Restore (both Restore wordings);
  - My Act withdraw;
  - Category remove;
  - for each one: the dialog appears, Cancel does nothing, and Confirm acts.
- [ ] `npm run verify` passes.

## Notes

- There is no component test seam for the UI (see earlier specs' Testing Decisions), so the browser check is the evidence.
- Land before registration opens on January 15, 2027: My Act withdraw is what Lead Performers use.
- No dependency change is needed. Set `type="button"` on the trigger rather than upgrading bits-ui.
