# 04: Every displayed time is in the show's time zone

**What to fix:** Times are formatted during server rendering in the server's zone (UTC on Vercel) and never corrected in the browser. Format every displayed time in one fixed show time zone, America/New_York, defined once in the browser-safe display helpers. Label "ET" once per list or page where it isn't obvious. Must land before the move to Vercel.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/routes/staff/check-in/+page.svelte`: `new Intl.DateTimeFormat(undefined, { timeStyle: 'short' })`.
- `src/lib/components/ActScorecards.svelte`: `date.toLocaleString()`.
- `formatTimestamp` in `src/lib/act-display.ts` defaults to the viewer's zone. It's used by `admin/acts/+page.svelte` and `staff/media-links/+page.svelte`.
- Search for any other `toLocale*` or `Intl.DateTimeFormat` use.

## Acceptance criteria

- [x] One show time zone constant. Every displayed time goes through helpers that pass it, and no helper falls back to the viewer's or server's zone.
- [x] Unit tests: a known instant formats as Eastern time while the test process runs in UTC (set `TZ` or equivalent in the test).
- [x] An "ET" label once per list or page where needed.
- [ ] (left for the orchestrator) Browser check, recorded here: with the dev server started with `TZ=UTC`, the check-in times, Admin Acts, Media Links and Scorecard times show Eastern time, and there is no hydration mismatch.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Comments

Browser check (orchestrator, 2026-12-20): not run with TZ=UTC. Check-In, Media Links ("Changed (ET)") and Scorecards ("Times are in ET.") show the ET labels on a machine already in Eastern time. Still to do: start the server with TZ=UTC and compare.
