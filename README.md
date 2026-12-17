# Winterfest Talent Show

Registration and show-day running of the BSA Winterfest talent show. Vocabulary is in `CONTEXT.md`; the spec and tickets are in `.scratch/talent-show/`.

SvelteKit 3 (Node adapter) with remote functions and async Svelte, Better Auth (email and password), Drizzle ORM, and Postgres 17.

## Development

Requires Node 22.17+ and Docker (the tests start Postgres with Testcontainers).

```sh
npm install
cp .env.example .env            # then fill in BETTER_AUTH_SECRET and INITIAL_ADMIN_EMAIL
docker run -d --name talent-pg -e POSTGRES_USER=talent -e POSTGRES_PASSWORD=talent \
  -e POSTGRES_DB=talent -p 5432:5432 postgres:17-alpine
npm run db:migrate
npm run dev
```

### Resetting your local database once

The migration history was restarted as a single initial migration before the first deployment. If your local database was created from the old history, reset it once: remove the container and its volume, start it again, and migrate.

```sh
docker rm -f -v talent-pg
docker run -d --name talent-pg -e POSTGRES_USER=talent -e POSTGRES_PASSWORD=talent \
  -e POSTGRES_DB=talent -p 5432:5432 postgres:17-alpine
npm run db:migrate
```

Sign up with the `INITIAL_ADMIN_EMAIL` address to get an Admin account.

| Command               | What it does                                                       |
| --------------------- | ------------------------------------------------------------------ |
| `npm test`            | Vitest integration tests against a throwaway Postgres container    |
| `npm run check`       | Type-check everything, including `.svelte` files                   |
| `npm run db:generate` | Generate a migration in `drizzle/` after changing the Drizzle schema |
| `npm run db:migrate`  | Apply migrations to `DATABASE_URL`                                 |

## Deployment (Docker Compose)

Runs on the home lab behind Nginx Proxy Manager (NPM). Services: `app` (SvelteKit server, publishes no host ports, joins the external NPM network), `db` (Postgres 17, internal network only), and `migrate` (one-off, behind a Compose profile). Named volume: `pg-data`.

1. `cp .env.example .env` and set `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `INITIAL_ADMIN_EMAIL`, and the public URL.
   - `ORIGIN` and `BETTER_AUTH_URL` must both equal the public HTTPS URL (for example `https://talent.example.org`). `ORIGIN` is baked into the build, so after changing it run `docker compose up -d --build app`.
   - If your NPM network is not called `nginx-proxy-manager_default`, set `PROXY_NETWORK` (`docker network ls`).
2. Deploy in this order:
   ```sh
   docker compose up -d db
   docker compose --profile migrate run --rm --build migrate
   docker compose up -d --build app
   ```
   Run the `migrate` step again after any update that adds a migration. It never starts automatically, and drizzle-kit is not in the `app` image.
3. In NPM, add a proxy host for the public domain pointing at `http://app:3000`, enable SSL, and on its **Advanced** tab add:
   ```
   client_max_body_size 100M;
   ```
   Without it NPM rejects Audio Track uploads larger than 1 MB. The app itself allows 100 MB (`BODY_SIZE_LIMIT`).
4. Open the public URL and sign up with `INITIAL_ADMIN_EMAIL` to get the Admin account.

### Teardown after the event

The show is one-off and holds minors' personal data (ADR 0001). Export anything you need to keep first, then remove the containers and the database volume:

```sh
docker compose --profile migrate down --volumes --rmi local
```

## Layout

- `src/lib/server/show/`: the show domain module. Every business rule and permission check lives here, independent of SvelteKit. Operations take an actor and a database handle, and throw `DomainError`.
- `src/lib/server/adapter.ts`: resolves the actor from the session for remote functions and maps `DomainError`s to HTTP errors or form issues.
- `src/lib/remote/`: remote functions (`query`, `form`, `command`), thin adapters over the domain module.
- `src/lib/server/create-auth.ts`: Better Auth configuration (role field, initial-admin hook). `auth.ts` wires it into SvelteKit.
- `src/test/`: test harness (container setup, database reset, actor factories).
