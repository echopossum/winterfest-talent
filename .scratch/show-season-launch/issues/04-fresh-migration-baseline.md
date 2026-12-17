# 04: Fresh migration baseline

**What to build:** Nothing has been deployed yet, so the migration history is restarted: every existing migration is replaced by a single initial migration generated from the launch schema (Media Link in, Audio Tracks out). The first Neon databases then start from one clean migration. The developer's local database is reset once to match.

**Blocked by:** 01 (Registration Open stops only new Acts), 03 (Media Links page and CSV replace Audio Tracks).

**Status:** ready-for-agent

- [ ] All existing migrations and their Drizzle journal/snapshot history are deleted
- [ ] One initial migration is generated from the current schema, and `drizzle-kit generate` afterwards reports no pending changes
- [ ] A fresh, empty local database migrates cleanly with `npm run db:migrate`
- [ ] The README tells the developer how to reset their local database once (remove the database container's volume, start it, migrate)
- [ ] `npm run verify` passes against the new baseline
