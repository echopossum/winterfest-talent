# 13: My Scorecards

**What to build:** A Judge has a read-only "My Scorecards" page listing every Scorecard they've submitted (including any an Admin entered on their behalf), with per-Category scores and the Scorecard Total, so they can stay consistent through the evening. They can't see other Judges' Scorecards. Covers spec stories 55–56.

**Blocked by:** 12 (Judging: submit a Scorecard)

**Status:** ready-for-agent

- [x] My Scorecards query returns only the acting Judge's Scorecards, each with the Act's Stage Number and Lead Performer, per-Category scores, and Scorecard Total
- [x] Judge-only page linked from Judging; read-only, with no edit or delete controls
- [x] Tests: a Judge sees only their own Scorecards; non-Judge actors are rejected

## Comments

- Domain read `listMyScorecards` in new `src/lib/server/show/my-scorecards.ts` (role must be exactly `judge`; filters by `judge_id`, so Admin-entered Scorecards for that Judge appear). Most recent first; scores in Category position order.
- Page at `/judging/scorecards`, linked from `/judging`. Read-only. Admins get `not_permitted` from the query.
