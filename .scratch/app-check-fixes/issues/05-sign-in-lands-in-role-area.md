# 05: Sign-in lands each role in its own area

**What to build:** After signing in, an Admin goes to /admin, Staff to /staff and a Judge to /judging. Anyone without a role goes to Home. Home itself has no redirect, and the header's Home link stays for every role, so the registration form is one tap away. Sign-up still goes to Home.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Where it happens

- `src/lib/remote/account.remote.ts`: `signIn` always does `redirect(303, '/')`.
- `src/lib/server/show/areas.ts`: add the landing rule here, beside `areasFor`. Admins have every area but land on Admin.

## Acceptance criteria

- [ ] An areas-module rule with tests (`areas.test.ts`) giving the landing path for Admin, Staff, Judge, a user without a role, and anonymous.
- [ ] `signIn` redirects using that rule for the account just signed in. `signUp` is unchanged.
- [ ] Home never redirects, and the header Home link is visible for every role.
- [ ] Browser check, recorded here: sign in as each role and see where you land, then reach Home's form from the header.
- [ ] `npm run verify` passes.
