# 01: Walking skeleton: accounts, sign-in, and the show domain module

**What to build:** A greenfield SvelteKit (TypeScript, Node adapter) app where a visitor can create an account with email and password, sign in, and sign out from any page. The account whose email matches `INITIAL_ADMIN_EMAIL` becomes an Admin on sign-up. Navigation reflects the signed-in account's role (none, Staff, Judge, Admin), even though the role pages are still placeholders. This ticket also sets the pattern every later ticket follows: a framework-agnostic show domain module whose operations take an actor and a database handle and return typed domain errors, thin remote-function adapters in front of it, and Vitest integration tests against a real Postgres via Testcontainers. See spec sections "Stack and deployment", "Module: show domain module", "Auth integration", and "Testing Decisions", plus ADR 0003.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] SvelteKit with remote functions and async Svelte enabled (both experimental flags), with Svelte and SvelteKit pinned to exact versions
- [x] Drizzle ORM and drizzle-kit migrations against Postgres 17; schema contains the Better Auth tables plus a role column on user (Staff, Judge, Admin, or none) that the client cannot set
- [x] Better Auth email/password only, with no email verification and no outgoing email; handler mounted in the server hooks; no admin-plugin HTTP endpoints exposed
- [x] Database hook on user creation grants Admin when the email matches `INITIAL_ADMIN_EMAIL`, case-insensitively
- [x] Sign up, sign in, and a clearly visible Sign out button on every signed-in page
- [x] Show domain module exists with an actor type (anonymous, or user id and role), a typed domain error set (not permitted, Act locked, Registration closed, already has an Act, Categories Locked, duplicate Scorecard, last Admin, validation failure), and an adapter helper that resolves the actor from the session and maps domain errors
- [x] Role-aware navigation shell, with placeholder pages for Staff, Judge, and Admin areas
- [x] Vitest and Testcontainers harness: schema built by running the real migrations, data reset between tests, factories for each actor kind
- [x] Test: `INITIAL_ADMIN_EMAIL` promotion, including case-insensitive matching, and no promotion for other emails

## Comments

**Implemented** (2026-10-10). Notes for later tickets:

- Built on SvelteKit 3.0.1 / Svelte 5.57.2 (what `sv` 1.1.1 scaffolds). Better Auth 1.7.7 still declares `@sveltejs/kit ^2` as an optional peer; `package.json` overrides it. Its SvelteKit integration imports nothing from SvelteKit, so this is safe.
- **For ticket 02:** SvelteKit 3's adapter-node no longer reads `ORIGIN`; set `paths.origin` in the `sveltekit()` options in `vite.config.ts` instead (needed for CSRF checks behind Nginx Proxy Manager). Env vars are declared and validated in `src/env.ts`; add `BODY_SIZE_LIMIT` and the audio directory there. The build runs without secrets (`building` is respected in `src/env.ts` and `src/lib/server/auth.ts`).
- Sign-up also asks for a name, because Better Auth requires one, and it identifies accounts in the Admin user list.
- Pattern: domain module in `src/lib/server/show/` (import from its `index.ts`); remote functions in `src/lib/remote/` call it through `runAsActor` / `runFormAsActor` in `src/lib/server/adapter.ts`. Tests use `src/test/factories.ts` and a fresh, migrated Postgres container per run.
