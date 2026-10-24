# 15: Admin: Scorecards for an Act

**What to build:** On an Act's Admin detail view, an Admin sees every Scorecard for that Act: each Category score, the Judge it belongs to, who entered it, and when it was last edited. They can edit a Scorecard's scores, which records them as last editor with a timestamp, or delete a Scorecard to free that Judge's slot for the Act. Deleting every Scorecard unlocks Categories. Removing the Judge role from an account with Scorecards is blocked until those Scorecards are deleted. Covers spec stories 73–75 and the Judge-role-removal rule.

**Blocked by:** 12 (Judging: submit a Scorecard), 14 (Admin: Acts)

**Status:** ready-for-agent

- [x] Scorecards for an Act query (Admin only): per-Category scores, Scorecard Total, Judge, entered-by, last-edited-by, last-edited-at
- [x] Edit Scorecard form (Admin only), with the same score validation as submission; records last-edited-by and last-edited-at
- [x] Delete Scorecard command (Admin only) with confirmation; frees the (Act, Judge) slot so the Act reappears in that Judge's dropdown
- [x] Deleting the last remaining Scorecard unlocks Categories
- [x] Set role rejects removing the Judge role from an account that has Scorecards, with a message saying to delete them first
- [x] Tests: Admin edit stamps; delete frees the slot; Categories unlock after all Scorecards are deleted; Judge-role removal blocked and then allowed; Judges and Staff rejected

## Comments

- Domain: `src/lib/server/show/admin-scorecards.ts` (`listScorecardsForAct`, `editScorecard`, `deleteScorecard`), Admin only. `completeScores` is now exported from scorecards.ts and shared with submission. Edit replaces all score rows in one transaction and stamps last-edited-by/at; judge and entered-by are unchanged.
- Categories Locked is derived from Scorecard existence, so deleting the last Scorecard unlocks with no extra code.
- `setUserRole` blocks Judge to anything else when the account has Scorecards (`validation_failure`, "Delete them before removing the Judge role"). No new error code.
- Remotes: `src/lib/remote/admin-scorecards.remote.ts`; UI: `ActScorecards.svelte` mounted in the `#scorecards` section of `/admin/acts/[id]`. Not browser-tested.
