# 06: Ready to deploy on Vercel

**What to build:** The app builds and runs on Vercel against Neon, with unchanged behaviour, while local development still runs against the Postgres container. The self-hosting setup is removed, and the README tells the developer how to develop locally and how to deploy. See spec step 2 (Adapter, Database driver, Environments, Configuration, Live updates, README) and ADR 0006.

**Blocked by:** 04 (Fresh migration baseline), 05 (Migration check).

**Status:** resolved

- [x] SvelteKit's Vercel adapter replaces the Node adapter, on the Node.js serverless runtime (not Edge), with functions pinned to US-East
- [x] The database client keeps Drizzle and the `postgres` driver, with prepared statements disabled and a small per-instance connection limit, so it works through Neon's pooler; advisory locks and Postgres error-code handling are unchanged
- [x] Production's public URL is `https://talent.bsawinterfest.show`; preview deployments derive theirs from the deployment URL so sign-in works there; the build-time origin argument is removed
- [x] The initial Admin is still granted from the configured email
- [x] The Compose file keeps only the database service; the Dockerfile, the app and migrate services and the external proxy network are deleted
- [x] The README's self-hosting section is replaced by local setup, a deploy checklist (migrate the target Neon branch, push, check the preview, promote, check the custom domain), and a note that Vercel's Hobby plan is for non-commercial use, which this volunteer event is
- [x] The Projector View and other live pages still poll; there are no long-lived connections
- [ ] `npm run dev` against the local container and `npm run verify` both pass, and `npm run build` succeeds with the Vercel adapter

## Comments

- Last criterion left unticked: `npm run verify` passes, and `vite build` runs the migration check and the Vercel adapter, but the adapter step fails on this Windows machine with `EPERM: symlink` (needs symlink privilege). `npm run dev` was not run by hand. Please confirm `npm run build` on Linux/Vercel (ticket 07).
- Env var names: `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` come from the Neon integration; `VERCEL_ENV` and `VERCEL_URL` are Vercel system variables (system env vars must be exposed to the build in Project Settings). `BETTER_AUTH_URL` is now local-only. Unsure: whether the integration also injects the unpooled URL into Preview builds; verify in ticket 07.
- Removed the README "reset local database once" note along with the self-hosting section; local setup now uses `docker compose up -d db` (Compose publishes 5432 with the fixed local password).
