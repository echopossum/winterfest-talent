# 16: Scoring on Behalf

**What to build:** An Admin opens Judging and chooses a Judge from a "Scoring for" list. The dropdown then shows what that Judge still needs to score, and the Admin fills in a Scorecard that belongs to that Judge and records the Admin as "entered by". An Admin can never submit a Scorecard as themselves. Covers spec stories 76–77.

**Blocked by:** 12 (Judging: submit a Scorecard)

**Status:** ready-for-agent

- [ ] Judging page is available to Admins, with a required "Scoring for" picker listing the Judging Panel
- [ ] Judge's dropdown query accepts a chosen Judge when the actor is an Admin
- [ ] Submit Scorecard with an Admin actor requires a target Judge; the Scorecard's Judge is that account and entered-by is the Admin
- [ ] Submitting without a target Judge, or targeting an account without the Judge role, is rejected
- [ ] A Judge can't submit on behalf of another Judge
- [ ] Changing the picker resets the in-progress form, since it's a different Judge's Scorecard
- [ ] Tests: Scoring on Behalf records entered-by; Admin can't submit as self; target must hold the Judge role; dropdown computed for the chosen Judge; duplicate slot rejected
