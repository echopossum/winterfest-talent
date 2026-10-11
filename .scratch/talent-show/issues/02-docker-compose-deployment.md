# 02: Docker Compose deployment and README

**What to build:** The organizer can bring the whole stack up on the home lab with Docker Compose behind Nginx Proxy Manager: start the database, run migrations by hand with a one-off command, start the app, and reach it at the public HTTPS URL. After the event, one documented teardown removes the containers and all personal data and audio. See spec "Stack and deployment" and "Operations" stories 88–91, plus ADR 0001.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [ ] `app` service (SvelteKit server image) joins the existing Nginx Proxy Manager network as an external network and publishes no host ports
- [ ] `db` service (Postgres 17) on an internal network only
- [ ] `migrate` one-off service running drizzle-kit migrate, behind a Compose profile so it never starts automatically; drizzle-kit is not in the app image
- [ ] Named volumes `pg-data` and `audio-data`, with `audio-data` mounted into `app` at the configured audio directory
- [ ] All configuration through environment variables: database URL, Better Auth secret, `BETTER_AUTH_URL`, `ORIGIN`, `BODY_SIZE_LIMIT` (100M), `INITIAL_ADMIN_EMAIL`, audio directory; an example env file is provided
- [ ] README documents: deploy order (db up, run migrate, app up); `ORIGIN` and `BETTER_AUTH_URL` must equal the public HTTPS URL; the Nginx Proxy Manager proxy host Advanced setting `client_max_body_size 100M;`; teardown that removes the containers and both volumes
- [ ] Following the README from scratch yields a working sign-up at the public URL, with the initial admin promoted
