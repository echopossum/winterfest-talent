# 06: Ready to deploy on Vercel

**What to build:** The app builds and runs on Vercel against Neon, with unchanged behaviour, while local development still runs against the Postgres container. The self-hosting setup is removed, and the README tells the developer how to develop locally and how to deploy. See spec step 2 (Adapter, Database driver, Environments, Configuration, Live updates, README) and ADR 0006.

**Blocked by:** 04 (Fresh migration baseline), 05 (Migration check).

**Status:** ready-for-agent

- [ ] SvelteKit's Vercel adapter replaces the Node adapter, on the Node.js serverless runtime (not Edge), with functions pinned to US-East
- [ ] The database client keeps Drizzle and the `postgres` driver, with prepared statements disabled and a small per-instance connection limit, so it works through Neon's pooler; advisory locks and Postgres error-code handling are unchanged
- [ ] Production's public URL is `https://talent.bsawinterfest.show`; preview deployments derive theirs from the deployment URL so sign-in works there; the build-time origin argument is removed
- [ ] The initial Admin is still granted from the configured email
- [ ] The Compose file keeps only the database service; the Dockerfile, the app and migrate services and the external proxy network are deleted
- [ ] The README's self-hosting section is replaced by local setup, a deploy checklist (migrate the target Neon branch, push, check the preview, promote, check the custom domain), and a note that Vercel's Hobby plan is for non-commercial use, which this volunteer event is
- [ ] The Projector View and other live pages still poll; there are no long-lived connections
- [ ] `npm run dev` against the local container and `npm run verify` both pass, and `npm run build` succeeds with the Vercel adapter
