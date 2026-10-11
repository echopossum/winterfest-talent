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

Sign up with the `INITIAL_ADMIN_EMAIL` address to get an Admin account.

| Command               | What it does                                                       |
| --------------------- | ------------------------------------------------------------------ |
| `npm test`            | Vitest integration tests against a throwaway Postgres container    |
| `npm run check`       | Type-check everything, including `.svelte` files                   |
| `npm run db:generate` | Generate a migration in `drizzle/` after changing the Drizzle schema |
| `npm run db:migrate`  | Apply migrations to `DATABASE_URL`                                 |

## Layout

- `src/lib/server/show/`: the show domain module. Every business rule and permission check lives here, independent of SvelteKit. Operations take an actor and a database handle, and throw `DomainError`.
- `src/lib/server/adapter.ts`: resolves the actor from the session for remote functions and maps `DomainError`s to HTTP errors or form issues.
- `src/lib/remote/`: remote functions (`query`, `form`, `command`), thin adapters over the domain module.
- `src/lib/server/create-auth.ts`: Better Auth configuration (role field, initial-admin hook). `auth.ts` wires it into SvelteKit.
- `src/test/`: test harness (container setup, database reset, actor factories).
