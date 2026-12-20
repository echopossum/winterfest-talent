# 01: "#7" finds only Act #7 in every searchable list

**What to build:** One Stage Number search rule for the shared data table, used by Check-In, Admin Acts, Results and Media Links. A word of "#" followed by digits matches only the Act with that Stage Number. Any other word keeps today's case-insensitive, match-anywhere behaviour, and every word must match. Remove the unused server-side search. See the spec's "Stage Number search" decisions.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Where it happens

- `src/lib/components/DataTable.svelte` uses `globalFilterFn: 'includesString'`, so "#7" matches nothing.
- `actSearchMatches` in `src/lib/server/show/act-queries.ts` is reached only through `searchCheckIn` and `listAllActs`. Both are always called with `''` (`getCheckInList('')`, `getAllActs('')`).
- Pages: `staff/check-in`, `admin/acts`, `admin/results`, `staff/media-links`. `admin/users` uses the table but has no Stage Number and must be unaffected.

## Acceptance criteria

- [ ] A pure, browser-safe matcher with unit tests:
  - "#7" matches #7 but not #17 or #70;
  - "7" still matches anywhere, as today;
  - with several words, all must match;
  - case is ignored.
- [ ] Each of the four tables tells the matcher which value is its Stage Number. Users is unchanged.
- [ ] The server-side search and its query parameter are removed from the Check-In and Admin Acts reads and their remote functions. Tests and callers are updated.
- [ ] Browser check, recorded here: "#7", "7" and a name search on each of the four pages.
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] `npm run verify` passes.
