# Hosted on Vercel and Neon Postgres, not self-hosted

The show can't depend on a home internet connection on show day, so the app moves from a self-hosted Docker stack to Vercel (serverless, at talent.bsawinterfest.show) with Postgres on Neon's free tier. At one show's volume (~100 Acts, a handful of Judges and Staff, live for about two months) both free tiers have headroom to spare. Neon was picked because the app is already Postgres throughout: Drizzle's pg schema, Postgres error codes, Testcontainers-based tests, and the transaction-scoped advisory locks that serialise Act lifecycle moves and Scorecard saves (ADRs 0004, 0005). Local development keeps a Postgres container. Media is no longer stored by the app at all: Acts give a Media Link instead, which supersedes ADR 0002.

## Considered Options

- **Turso (libSQL/SQLite)**: rejected; it would mean rewriting the schema, both advisory locks, and the test harness weeks before the show, for no gain at this scale.
- **Supabase**: also Postgres and a near drop-in, but free projects pause after a week without activity, which could take the site down during a quiet stretch of registration until someone un-pauses it by hand.

## Consequences

- Migrations are run by hand against Neon's direct (unpooled) URL, not on every Vercel build, so preview deploys never migrate a database.
- Live views poll rather than hold open connections (no server-sent events), since serverless functions don't keep long-lived connections or share in-memory state.
