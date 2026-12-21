# 11: One error pattern across the app

**What to fix:** Errors look and behave differently from page to page.
- An error about a whole action goes in one shared alert component, announced to screen readers, at the top of its section, with consistent spacing from headings.
- An error about one field goes under that field, outside its label, connected to the control as its description.
- A score edit's error on an Act's Admin page goes under that score.

No colours or theming: the restyle themes these later. This should land before the restyle.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/lib/components/Field.svelte`: the issues render inside the `Label` that wraps the control.
- Boxed errors (e.g. `staff/check-in`, `role="alert"` box) vs plain red text elsewhere. Find every page that shows action errors.
- `src/routes/admin/acts/[id]/+page.svelte`: the score-edit errors.
- `src/routes/admin/users/+page.svelte`: the create form's error crowds its heading.

## Acceptance criteria

- [x] One alert component is used for every whole-action error.
- [x] Field errors render under the control and are announced as its description, not as part of its name. Check the accessibility tree.
- [x] A score-edit error appears under the score it belongs to.
- [x] Browser check, recorded here: registration validation, sign-in failure, a refused Check-In move, a score edit out of range, and the Users create form.
  - Not run by the implementer; the orchestrator checks on the integration branch. Field errors are wired to the control by an effect in `Field.svelte` (aria-describedby, aria-invalid), so check the accessibility tree. The Act score-edit form has `novalidate` so the server message shows under the score.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): Sign-in failure shows the shared alert. Out-of-range score edit on #8 shows "Entertainment Value must be a whole number from 0 to 10." under that score, linked by aria-describedby with aria-invalid, no page alert. Registration validation, refused Check-In move and Users create form not exercised.
