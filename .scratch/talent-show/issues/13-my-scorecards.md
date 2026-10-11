# 13: My Scorecards

**What to build:** A Judge has a read-only "My Scorecards" page listing every Scorecard they've submitted (including any an Admin entered on their behalf), with per-Category scores and the Scorecard Total, so they can stay consistent through the evening. They can't see other Judges' Scorecards. Covers spec stories 55–56.

**Blocked by:** 12 (Judging: submit a Scorecard)

**Status:** ready-for-agent

- [ ] My Scorecards query returns only the acting Judge's Scorecards, each with the Act's Stage Number and Lead Performer, per-Category scores, and Scorecard Total
- [ ] Judge-only page linked from Judging; read-only, with no edit or delete controls
- [ ] Tests: a Judge sees only their own Scorecards; non-Judge actors are rejected
