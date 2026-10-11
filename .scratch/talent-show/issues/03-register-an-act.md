# 03: Register an Act, with the Registration Open switch

**What to build:** An Admin turns Registration Open on and off from a Settings page. A signed-in user with no Act sees the registration form on their home page while Registration Open is on, and a "registration is closed" notice when it's off. Submitting the form creates the Act and assigns its permanent Stage Number, and the home page then shows the Act with its Stage Number prominently. An account can't register a second active Act. Covers spec stories 7–16, 18–21, and 69, without the Audio Track (that's ticket 05) and without editing or withdrawing (ticket 04).

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [ ] Settings is a single row holding Registration Open, off on a fresh deployment
- [ ] Admin-only Settings page toggles Registration Open (a command); non-Admins get "not permitted"
- [ ] Acts schema per spec (Lead Performer first and last name, email, phone, unit type enum Post/Crew/Ship/Troop/Other, nullable unit number, Council, nullable description, status, lifecycle timestamps, nullable owner), plus Performers (Act, position, first and last name)
- [ ] Stage Numbers come from a Postgres sequence: sequential, unique, never reused, gaps acceptable
- [ ] Partial unique index: at most one non-Withdrawn Act per owner
- [ ] Registration form: email prefilled from the account and editable; US phone accepted in common formats (with or without +1, punctuation, spaces), stored as 10 digits, displayed as (555) 123-4567; unit number required unless unit type is Other; "+ Add performer" adds one row at a time and rows can be removed; description hint says it may be read aloud
- [ ] Register is a `form` remote function with Standard Schema validation that shows field errors inline
- [ ] Home page shows the Act and its Stage Number prominently once registered
- [ ] Tests: register requires Registration Open; second active Act is rejected with "already has an Act"; Stage Numbers are sequential; phone normalization (accepted and rejected inputs); unit-number requirement; anonymous actor can't register; only Admin can set Registration Open
