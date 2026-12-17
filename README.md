# Winterfest Talent Show

Registration and show-day running of the BSA Winterfest talent show. Vocabulary is in `CONTEXT.md`; the spec and tickets are in `.scratch/talent-show/`.

SvelteKit 3 (Vercel adapter) with remote functions and async Svelte, Better Auth (email and password), Drizzle ORM, and Postgres 17 locally, Neon in production.

## Development

Requires Node 22.17+ and Docker (the tests start Postgres with Testcontainers).

```sh
npm install
cp .env.example .env            # then fill in BETTER_AUTH_SECRET and INITIAL_ADMIN_EMAIL
docker compose up -d db
npm run db:migrate
npm run dev
```

### Resetting your local database once

The migration history was restarted as a single initial migration before the first deployment. If your local database was created from the old history, reset it once: remove the db container and its volume, start it again, and migrate.

```sh
docker compose down --volumes
docker compose up -d db
npm run db:migrate
```

Sign up with the `INITIAL_ADMIN_EMAIL` address to get an Admin account.

| Command               | What it does                                                       |
| --------------------- | ------------------------------------------------------------------ |
| `npm test`            | Vitest integration tests against a throwaway Postgres container    |
| `npm run check`       | Type-check everything, including `.svelte` files                   |
| `npm run db:generate` | Generate a migration in `drizzle/` after changing the Drizzle schema |
| `npm run db:migrate`  | Apply migrations to `DATABASE_URL`                                 |

## Deployment (Vercel and Neon)

Hosted on Vercel (Node.js serverless functions in US-East) with Postgres on Neon, at https://talent.bsawinterfest.show (ADR 0006). One Neon project has two branches: `main` for production and `preview` for every Vercel preview deployment. Vercel's Hobby plan is for non-commercial use, which this volunteer event is.

Configuration, per Vercel environment: the Neon integration provides `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct); set `BETTER_AUTH_SECRET` and `INITIAL_ADMIN_EMAIL` yourself. `BETTER_AUTH_URL` is not needed: production uses the custom domain and previews use their deployment URL. The build fails if the target database is missing a migration, and migrations never run automatically.

### Deploy checklist

1. Migrate the target Neon branch by hand, with its direct URL: `DATABASE_URL=<unpooled URL of the preview branch> npm run db:migrate`.
2. Push. Vercel builds a preview deployment against the `preview` branch; the build's migration check stops it if step 1 was skipped.
3. Check the preview: sign in, and open the Projector View.
4. Migrate the `main` branch the same way, then promote the preview to production.
5. Check https://talent.bsawinterfest.show: sign in and load a few pages.

Live pages (such as the Projector View) poll; the app holds no long-lived connections.

### Teardown after the event

The show is one-off and holds minors' personal data (ADR 0001). Export anything you need to keep first, then delete the Vercel project and the Neon project.

## Layout

- `src/lib/server/show/`: the show domain module. Every business rule and permission check lives here, independent of SvelteKit. Operations take an actor and a database handle, and throw `DomainError`.
- `src/lib/server/adapter.ts`: resolves the actor from the session for remote functions and maps `DomainError`s to HTTP errors or form issues.
- `src/lib/remote/`: remote functions (`query`, `form`, `command`), thin adapters over the domain module.
- `src/lib/server/create-auth.ts`: Better Auth configuration (role field, initial-admin hook). `auth.ts` wires it into SvelteKit.
- `src/test/`: test harness (container setup, database reset, actor factories).
