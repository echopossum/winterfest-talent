# 01: Walking skeleton: accounts, sign-in, and the show domain module

**What to build:** A greenfield SvelteKit (TypeScript, Node adapter) app where a visitor can create an account with email and password, sign in, and sign out from any page. The account whose email matches `INITIAL_ADMIN_EMAIL` becomes an Admin on sign-up. Navigation reflects the signed-in account's role (none, Staff, Judge, Admin), even though the role pages are still placeholders. This ticket also sets the pattern every later ticket follows: a framework-agnostic show domain module whose operations take an actor and a database handle and return typed domain errors, thin remote-function adapters in front of it, and Vitest integration tests against a real Postgres via Testcontainers. See spec sections "Stack and deployment", "Module: show domain module", "Auth integration", and "Testing Decisions", plus ADR 0003.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] SvelteKit with remote functions and async Svelte enabled (both experimental flags), with Svelte and SvelteKit pinned to exact versions
- [ ] Drizzle ORM and drizzle-kit migrations against Postgres 17; schema contains the Better Auth tables plus a role column on user (Staff, Judge, Admin, or none) that the client cannot set
- [ ] Better Auth email/password only, with no email verification and no outgoing email; handler mounted in the server hooks; no admin-plugin HTTP endpoints exposed
- [ ] Database hook on user creation grants Admin when the email matches `INITIAL_ADMIN_EMAIL`, case-insensitively
- [ ] Sign up, sign in, and a clearly visible Sign out button on every signed-in page
- [ ] Show domain module exists with an actor type (anonymous, or user id and role), a typed domain error set (not permitted, Act locked, Registration closed, already has an Act, Categories Locked, duplicate Scorecard, last Admin, validation failure), and an adapter helper that resolves the actor from the session and maps domain errors
- [ ] Role-aware navigation shell, with placeholder pages for Staff, Judge, and Admin areas
- [ ] Vitest and Testcontainers harness: schema built by running the real migrations, data reset between tests, factories for each actor kind
- [ ] Test: `INITIAL_ADMIN_EMAIL` promotion, including case-insensitive matching, and no promotion for other emails
