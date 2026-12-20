# 04: Act views: one allowlist per audience

**What to build:** A new Act views module holds one allowlist mapper per audience: Owner, Admin, show day (Staff and Judges), Projector, Media Links and Results. Every show-module operation that returns an Act or Act-derived rows returns one of these, so a column added to Acts later stays private until someone deliberately allows it. Spec: `.scratch/architecture-deepening/spec.md`, section "Act views". See **Contact Details** and **Media Link** in `CONTEXT.md`.

**Blocked by:** 01 (the stage), 02 (phones formatted at render)

**Status:** ready-for-agent

- [ ] Owner view: the Lead Performer's own Act, including Contact Details, plus why it is locked (if it is).
- [ ] Admin view: every Act field except the owning account's id, plus Performers. The Admin Acts list and the Admin single-Act read both return it, and the two current Admin single-Act reads merge into one operation.
- [ ] Show-day view: today's Staff/Judge allowlist, moved into the module unchanged. Judging's scorable-Act shape builds on it.
- [ ] Projector view: Stage Number, short name and Unit label only. The Projector View maps rows from the stage instead of narrowing its own column select. Its output is unchanged.
- [ ] Media Links view: today's row, unchanged. The CSV is unchanged, including formula neutralising.
- [ ] Results view: the ranking fields plus Contact Details. The top-5 rule is **kept** in this ticket; ticket 06 removes it. Ranking, ties and shortfall flags stay in the Results module.
- [ ] The comment on the show-day view that calls Media Links Admin-only now says: Staff and Admins see Media Links, on the Media Links list only; Judges never do.
- [ ] The Contact Details test becomes one table. For every operation that returns an Act (Owner, Admin list and single read, Check-In, Backstage, Judging, Projector View, Media Links, Results), it asserts the exact field set per audience. Contact Details, the owning account and the Media Link appear only where allowed. Prior art: the existing per-view field-set tests and the table-driven permissions test.
- [ ] Other existing tests pass, with only mechanical updates (merged Admin read, no owner id in the Admin view).
- [ ] Show-module exports with no caller outside the module (tests aside) are dropped from its public exports.
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] `npm run verify` passes
