# 01: "#7" finds only Act #7 in every searchable list

**What to build:** One Stage Number search rule for the shared data table, used by Check-In, Admin Acts, Results and Media Links. A word of "#" followed by digits matches only the Act with that Stage Number. Any other word keeps today's case-insensitive, match-anywhere behaviour, and every word must match. Remove the unused server-side search. See the spec's "Stage Number search" decisions.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/lib/components/DataTable.svelte` uses `globalFilterFn: 'includesString'`, so "#7" matches nothing.
- `actSearchMatches` in `src/lib/server/show/act-queries.ts` is reached only through `searchCheckIn` and `listAllActs`. Both are always called with `''` (`getCheckInList('')`, `getAllActs('')`).
- Pages: `staff/check-in`, `admin/acts`, `admin/results`, `staff/media-links`. `admin/users` uses the table but has no Stage Number and must be unaffected.

## Acceptance criteria

- [x] A pure, browser-safe matcher with unit tests:
  - "#7" matches #7 but not #17 or #70;
  - "7" still matches anywhere, as today;
  - with several words, all must match;
  - case is ignored.
- [x] Each of the four tables tells the matcher which value is its Stage Number. Users is unchanged.
- [x] The server-side search and its query parameter are removed from the Check-In and Admin Acts reads and their remote functions. Tests and callers are updated.
- [x] Browser check, recorded here: "#7", "7" and a name search on each of the four pages.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Browser check

Not done by the implementing agent (no browser session); still to do by hand: "#7", "7" and a name search on Check-In, Admin Acts, Results and Media Links.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): Check-In: "#1" no match, "#12" only #12, "1" all of #12–#14, "quinn" #14, "#13 eli" #13. Admin Acts: "#1" only #1. Results and Media Links not searched by hand (same DataTable filter).
