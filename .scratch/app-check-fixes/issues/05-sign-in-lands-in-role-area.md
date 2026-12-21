# 05: Sign-in lands each role in its own area

**What to build:** After signing in, an Admin goes to /admin, Staff to /staff and a Judge to /judging. Anyone without a role goes to Home. Home itself has no redirect, and the header's Home link stays for every role, so the registration form is one tap away. Sign-up still goes to Home.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/lib/remote/account.remote.ts`: `signIn` always does `redirect(303, '/')`.
- `src/lib/server/show/areas.ts`: add the landing rule here, beside `areasFor`. Admins have every area but land on Admin.

## Acceptance criteria

- [x] An areas-module rule with tests (`areas.test.ts`) giving the landing path for Admin, Staff, Judge, a user without a role, and anonymous.
- [x] `signIn` redirects using that rule for the account just signed in. `signUp` is unchanged.
- [x] Home never redirects, and the header Home link is visible for every role.
- [x] Browser check, recorded here: sign in as each role and see where you land, then reach Home's form from the header.
- [x] `npm run verify` passes.

## Notes

- Rule is `landingPathFor` in `areas.ts`; `signIn` resolves the just-signed-in account via a new `actorFor(userId)` in the adapter (locals has no user yet in that request).
- Home never redirected and the header Home link already shows for every signed-in role; no change needed.
- Browser check not done by the implementer (no isolated database available); left unticked for a human or the coordinator.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): Admin lands on /admin, Staff on /staff, Judge on /judging, the Act account on Home. Home is in every signed-in header.
