# 05: Migration check

**What to build:** A deploy fails, with a clear instruction, if the target database is missing a migration, so code that expects new tables can't go live before they exist. A new module, given a database connection string, reports whether every migration in the repo's Drizzle journal is recorded as applied, and names any that aren't. A build step runs it read-only and never applies migrations itself. See spec step 2, "Migration check", and user stories 36–38.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The module reports "up to date" for a fully migrated database
- [ ] It names the missing migration for a database missing the latest one
- [ ] It reports all migrations missing for an empty database
- [ ] It never changes the database it checks
- [ ] A build step runs it against the environment's direct (unpooled) connection string and fails with "Run `npm run db:migrate` against the <environment> database first" when anything is missing; it names the environment (production or preview)
- [ ] Tests run the module against a Postgres test container for the cases above
- [ ] Local development and `npm run verify` aren't blocked by the build step (it runs only where a target database is configured)
- [ ] `npm run verify` passes
