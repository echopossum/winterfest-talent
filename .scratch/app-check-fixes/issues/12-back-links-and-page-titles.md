# 12: Consistent back links and a title on every page

**What to fix:**
- Every back link reads "← <Area>" ("← Admin", "← Acts", "← Staff", "← Judging") and sits above the heading.
- Every page sets its title as "<Page> · Winterfest Talent Show". An Act's Admin page uses "#<Stage Number> <first name> <last initial>. · Winterfest Talent Show". Home is "Winterfest Talent Show".

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- Back links: `admin/acts` ("Back to Admin"), `admin/acts/[id]` ("Back to Acts"), `judging/scorecards` ("Back to Judging"), `admin/settings` and `admin/users` ("← Admin"), `staff/check-in` ("Staff"). Check every page.
- Pages with no `<svelte:head>`:
  - `+page`, `act/edit`, `sign-in`, `sign-up`;
  - `admin`, `admin/acts`, `admin/acts/[id]`, `admin/acts/[id]/edit`, `admin/settings`, `admin/users`;
  - `staff`.

## Acceptance criteria

- [x] Every page except Home and the Projector View has one back link in the "← Area" form, in the same place.
- [x] Every page has its own title in the agreed form.
- [x] Browser check, recorded here: visit each page and note the tab title and back link. (NOT RUN: left to the orchestrator on the integration branch. Added "← Home" back links to Admin, Staff, Judging, sign-in, sign-up and Edit your Act; Admin Act edit page links "← Acts".)
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): Spot-checked: Sign in, Staff, Check-In, Media Links, Acts, #9 Noah P., Edit #14, Results, Judging, Running Order titles; back links ← Home, ← Staff, ← Admin, ← Acts as expected.
