# 03: Register an Act, with the Registration Open switch

**What to build:** An Admin turns Registration Open on and off from a Settings page. A signed-in user with no Act sees the registration form on their home page while Registration Open is on, and a "registration is closed" notice when it's off. Submitting the form creates the Act and assigns its permanent Stage Number, and the home page then shows the Act with its Stage Number prominently. An account can't register a second active Act. Covers spec stories 7–16, 18–21, and 69, without the Audio Track (that's ticket 05) and without editing or withdrawing (ticket 04).

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [x] Settings is a single row holding Registration Open, off on a fresh deployment
- [x] Admin-only Settings page toggles Registration Open (a command); non-Admins get "not permitted"
- [x] Acts schema per spec (Lead Performer first and last name, email, phone, unit type enum Post/Crew/Ship/Troop/Other, nullable unit number, Council, nullable description, status, lifecycle timestamps, nullable owner), plus Performers (Act, position, first and last name)
- [x] Stage Numbers come from a Postgres sequence: sequential, unique, never reused, gaps acceptable
- [x] Partial unique index: at most one non-Withdrawn Act per owner
- [x] Registration form: email prefilled from the account and editable; US phone accepted in common formats (with or without +1, punctuation, spaces), stored as 10 digits, displayed as (555) 123-4567; unit number required unless unit type is Other; "+ Add performer" adds one row at a time and rows can be removed; description hint says it may be read aloud
- [x] Register is a `form` remote function with Standard Schema validation that shows field errors inline
- [x] Home page shows the Act and its Stage Number prominently once registered
- [x] Tests: register requires Registration Open; second active Act is rejected with "already has an Act"; Stage Numbers are sequential; phone normalization (accepted and rejected inputs); unit-number requirement; anonymous actor can't register; only Admin can set Registration Open

## Comments

**Implemented** (2026-10-23). Notes for later tickets:

- Domain: `registerAct`, `getMyAct` (`acts.ts`), `isRegistrationOpen` / `setRegistrationOpen` (`settings.ts`), and `actDetailsSchema` / `normalizePhone` / `formatPhone` (`act-details.ts`), all exported from the show module's `index.ts`. `getMyAct` returns the account's non-Withdrawn Act with its Performers (ordered by position), or null.
- `actDetailsSchema` is the single source of the Act-detail rules. The `register` form uses it for inline errors and the domain parses with it again. Its output is valid input (blank optional fields stay `''`, phone becomes 10 digits), because the form adapter passes the parsed details on. Remote form inputs can't contain `null`. `parseActDetails` turns blanks into `null` for storage. **Ticket 04's edit form should reuse it.**
- Unit number is dropped (stored null) when unit type is Other.
- Stage Numbers use the standalone `stage_number_seq` sequence. Test truncation (`restart identity`) doesn't reset it, so tests should assert relative numbers, not literal 1, 2, 3.
- The second-Act rule is enforced by the partial unique index `acts_one_active_per_owner`. `registerAct` maps that constraint violation to `already_has_act`, so concurrent registrations are safe too. Withdrawing (ticket 04) just needs to set status `withdrawn` to free the slot.
- The settings row is seeded by custom SQL at the end of `0002_register_an_act.sql`. Tests truncate it, so `isRegistrationOpen` treats a missing row as off and `setRegistrationOpen` upserts. Keep that custom SQL if the migration is regenerated.
- `isRegistrationOpen(db)` takes no actor, because it's public. The `getRegistrationOpen` query in `settings.remote.ts` is what the home page and the Settings page use. The `setRegistrationOpen` command refreshes it.
- UI: `src/lib/components/RegisterActForm.svelte` (Performer rows are driven by `register.fields.performers.value()` / `.set()`) and `MyAct.svelte`. Settings page is at `/admin/settings`. Phone is formatted for display in the `getMyAct` remote query.
- Smoke-tested no-JS against a dev server: closed notice, Admin toggle (non-Admin gets 403), inline field errors, registration, and the home page showing the Stage Number. "+ Add performer" and "Remove" need JS and were not tested in a browser.
