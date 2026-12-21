# 10: Judging page fixes

**What to fix:** four small fixes on the Judging page.
1. My Scorecards is shown only to Judges. Admins get 403 there today.
2. Next to Review Scorecard, a hint counts the Categories still to score, excluding Bonus Categories ("Score every Category to review (2 left)"). After a review attempt with Categories unscored, those Categories are marked.
3. When scoring on behalf of a Judge, the confirm names the Judge and the Act (e.g. "Submit Judge Avery's Scorecard for #8 Jamie R.?").
4. In the review, a blank Bonus Category shows "–", not "0 / 5". The total is unchanged.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/routes/judging/+page.svelte`:
  - line ~152, the My Scorecards link (`isAdmin` is already computed);
  - `complete`, line ~74;
  - the Review button, line ~287;
  - the confirm dialog and review.

## Acceptance criteria

- [x] An Admin sees no My Scorecards link, and a Judge still does.
- [x] The hint shows the remaining count and disappears once complete. Unscored Categories are marked after a review attempt.
- [x] The on-behalf confirm names the Judge. The Judge's own confirm is unchanged.
- [x] A blank Bonus Category reads "–" in the review.
- [x] Browser check, recorded here, as a Judge and as an Admin scoring on behalf.
  - NOT done by the implementer (no browser session); still to be run by a human or the orchestrator.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): Admin: no My Scorecards link; Judge: link shown. Review with nothing scored shows "(5 left)" and marks each required Category. Blank Judge's Choice reads "–". On-behalf confirm first read "Submit Judge Judge Blake's Scorecard for #8 Ava Kim?"; fixed to "Submit Judge Blake's Scorecard for #9 Noah P.?" (name as entered, Act as #N First L.).
