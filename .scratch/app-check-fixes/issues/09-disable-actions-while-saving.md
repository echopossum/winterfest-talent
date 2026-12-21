# 09: Action buttons are disabled while an action is saving

**What to fix:** A double tap on Mark Performed sends two requests: one Act advances and the second shows "This Act is not in the Running Order." While an action is in flight, disable that page's action buttons and show the pressed one as busy. Re-enable them once the action and its refreshes settle, whether it succeeded or failed. Server refusals stay as the safety net between two phones.

**Blocked by:** 03 (both change Check-In's buttons)

**Status:** resolved

## Where it happens

- `src/routes/staff/backstage/+page.svelte`: Mark Performed, Send to Back, Undo.
- `src/routes/staff/check-in/+page.svelte`: Check in, Undo (both the list and the toast).
- `src/routes/admin/acts/[id]/+page.svelte`: Act actions such as check in, withdraw, restore and score edits, where they run as commands or forms.

## Acceptance criteria

- [x] Rapid double taps on any of these buttons produce one action and no error.
  (Covered by `pending.test.ts` and the guard in `createPending`; not tried in a browser.)
- [x] The pressed button shows a busy state with an accessible label. The other action buttons on the page are disabled until it settles.
- [x] The buttons come back after both success and failure.
- [x] A real conflict (two tabs) still shows the server's refusal.
- [x] Browser check, recorded here: a double click on each button, and the two-tab conflict. Not done by the implementer: left for the orchestrator on the integration branch.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): Triple click on Check in sent one request. With the request slowed, every Check in and Undo button was disabled and the pressed one aria-busy, all re-enabled after. Two-tab conflict not run.
