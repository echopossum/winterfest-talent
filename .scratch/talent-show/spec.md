# Spec: Winterfest Talent Show app

Status: ready-for-agent

Vocabulary follows `CONTEXT.md`. Relevant ADRs: `docs/adr/0001-one-show-per-deployment.md`, `docs/adr/0002-audio-tracks-on-a-docker-volume.md`, `docs/adr/0003-remote-functions-and-async-svelte.md`.

## Problem Statement

The show's team runs the talent show at BSA Winterfest every year. Acts need to sign up ahead of time (and on show day), supply an Audio Track if they have one, and know the Stage Number they'll be called by. On the day, the team needs to run the show in the order Acts actually arrive rather than in registration order, keep the audience and performers informed of who's next, let Judges score each Act exactly once, fix scoring mistakes, and come out of the show knowing the Placings and which top-5 Finalists to contact for the final night. Doing this on paper and spreadsheets has meant out-of-order waits, confusion between same-numbered Units from different Councils, and scores that are hard to reconcile.

## Solution

A self-hosted web app, deployed fresh each year on the organizer's home lab behind Nginx Proxy Manager, and deleted when the event is over.

- Anyone can create an account (email and password) and register one Act, receiving a permanent Stage Number. They can edit or withdraw it and upload an optional Audio Track until the Act is Checked In.
- Staff run a check-in desk that puts Acts into the Running Order as they arrive, and a Backstage page that marks Acts Performed or sends them to the back.
- A public Projector View shows the Running Order.
- Judges score On Stage and Performed Acts against Admin-defined Categories, one Scorecard per Judge per Act, with a confirmation step.
- Admins manage Acts, users and roles, Categories, the Registration Open switch, and Scorecards, including Scoring on Behalf of an absent Judge.
- Admins see private Results: Acts ranked by Act Score, completeness checks, and contact details for the Finalists.
- Staff and Admins can download all Audio Tracks for the audio person's laptop.

## User Stories

### Accounts and sign-in

1. As a visitor, I want to create an account with my email and a password, so that I can register an Act.
2. As a visitor, I want to sign in with my email and password, so that I can get back to my Act.
3. As a signed-in user, I want a clearly visible Sign out button on every page, so that I don't leave my session open on a shared laptop.
4. As a user who forgot my password, I want an Admin to be able to reset it to a temporary password, so that I can get back in without the app sending email.
5. As the organizer deploying the app, I want the account whose email matches the configured initial admin email to become an Admin automatically when it signs up, so that a fresh deployment can be administered without database surgery.
6. As an Admin, I want to create an account directly (name, email, temporary password, optional role), so that a substitute Judge or Staff member who turns up on the day can start immediately.

### Registering an Act

7. As a signed-in user with no Act, I want my home page to show the registration form when Registration Open is on, so that I can sign up straight away.
8. As a signed-in user with no Act, I want my home page to tell me registration is closed when Registration Open is off, so that I understand why I can't register.
9. As a Lead Performer, I want to enter my first name and last name, so that the show knows who is performing and the Projector View can identify my Act.
10. As a Lead Performer, I want the email field filled in from my account but editable, so that the Act can be reached at the right address even if a parent's account registered it.
11. As a Lead Performer, I want to enter a US phone number in any common format, so that I'm not fighting the form. It is stored and shown in one consistent format.
12. As a Lead Performer, I want to choose my unit type from Post, Crew, Ship, Troop, or Other, so that my Unit is recorded consistently.
13. As a Lead Performer, I want to enter my unit number as text, required for every unit type except Other, so that unusual unit numbers still fit.
14. As a Lead Performer, I want to enter my Council, so that the show's team can tell my Unit apart from a same-numbered Unit elsewhere.
15. As a Lead Performer, I want to add Performers one row at a time with a "+ Add performer" button (first and last name each), and remove rows, so that solo Acts see no empty boxes and groups can list everyone.
16. As a Lead Performer, I want to optionally describe my Act, with a hint that it may be read aloud when we're introduced, so that the MC and Judges know what to expect.
17. As a Lead Performer, I want to optionally upload one Audio Track, so that the audio person can play it during my performance.
18. As a Lead Performer, I want to receive a Stage Number as soon as I register, so that I know the number I'll be called by.
19. As a Lead Performer, I want my signed-in home page to show my Act and its Stage Number prominently, so that I can find it again on show day.
20. As a user who already has an Act, I want to be prevented from registering a second Act on the same account, so that there are no duplicate entries.
21. As a group with members arriving separately, I want the Stage Number to stay the same no matter what happens to other Acts, so that the number we were told is always correct.

### Managing my Act before the show

22. As a Lead Performer, I want to edit any part of my Act while it is not Checked In and Registration Open is on, so that I can fix mistakes or change my act.
23. As a Lead Performer, I want to replace or remove my Audio Track while my Act is editable, so that the right song gets played.
24. As a Lead Performer, I want to withdraw my Act while it is not Checked In, so that I can pull out of the show.
25. As a Lead Performer whose Act was withdrawn, I want to be able to register a new Act from the same account, which gets a new Stage Number, so that changing my mind isn't a dead end.
26. As a Lead Performer whose Act is Checked In, I want to see that it is locked and that changes must go through an Admin, so that I understand why I can't edit it.

### Check-in desk

27. As Staff at the check-in desk, I want a single search box that matches Stage Number, Lead Performer name, Performer names, and unit number as I type, so that I can find an Act however people introduce themselves.
28. As Staff, I want the desk to list all Acts that are not yet Checked In, in Stage Number order, before I type anything, so that I can scan the list.
29. As Staff, I want to check in an Act with one tap, so that the line moves quickly.
30. As Staff, I want an Undo toast immediately after checking in, so that I can fix a mis-tap instantly.
31. As Staff, I want to see Checked In Acts in a separate section with an undo option, so that I can correct a mistake noticed later.
32. As Staff, I want an Act that is already Checked In to show when it checked in and its current position in the Running Order instead of a check-in button, so that I can answer "are we in?" without double check-ins.
33. As Staff, I want undoing a check-in to return the Act to Registered and remove it from the Running Order, so that the queue stays accurate.
34. As a Lead Performer who registers on my phone on show day, I want to be checked in like everyone else, so that I can still perform.

### Running Order and Backstage

35. As the show's team, I want the Running Order to be every Checked In Act that hasn't Performed, ordered by when it joined the queue, so that Acts perform in the order they arrived rather than by Stage Number.
36. As Staff backstage, I want to see the On Stage Act and the next few Acts, so that I can get the next performers ready.
37. As Staff backstage, I want to Mark Performed on the On Stage Act, so that it leaves the Running Order and the next Act moves up.
38. As Staff backstage, I want to Send to Back an Act that isn't ready, so that the show keeps moving without losing them.
39. As Staff backstage, I want a short "Recently performed" list with Undo, so that I can restore an Act I marked Performed by mistake to its previous place in the queue.
40. As Staff, I want the Backstage and check-in pages to refresh themselves every few seconds, so that two volunteers on different laptops see the same state.

### Projector View

41. As an audience member or performer, I want a projected screen showing the Running Order, so that I know who is On Stage and who is next.
42. As the show's team, I want the Projector View to need no sign-in, so that the unattended projector laptop isn't logged in as anyone.
43. As a parent, I want the Projector View to show only Stage Number, first name, last initial, and Unit, so that minors' personal details aren't on a public screen.
44. As an audience member, I want the On Stage Act shown large, the next ~10 Acts below it, and a "+N more" line, so that the screen stays readable with a long queue.
45. As the show's team, I want the Projector View to update itself within a few seconds of any check-in or backstage change, so that nobody has to touch the projector laptop.

### Judging

46. As a Judge, I want my dropdown to list the On Stage Act and Performed Acts I haven't scored yet, so that I can't score an Act that hasn't performed, or score one twice.
47. As a Judge, I want the On Stage Act pre-selected, so that I don't have to scroll in a dark room.
48. As a Judge, I want the dropdown's options to refresh automatically without changing a Scorecard I'm partway through, so that I never lose half-entered scores.
49. As a Judge, I want to see the Act's description and Performer names above the form, so that I remember which Act I'm scoring.
50. As a Judge, I want to score each Category with radio buttons from 0 to that Category's maximum, so that scoring is fast and only whole numbers are possible.
51. As a Judge, I want Submit to stay disabled until every non-Bonus Category has a score, so that I can't accidentally leave a gap that costs the Act points.
52. As a Judge, I want to leave a Bonus Category blank and have it count as 0, so that Judge's Choice is truly optional.
53. As a Judge, I want a confirmation dialog showing the Act, each Category's score, and the Scorecard Total before my Scorecard is final, so that I can catch a mis-click.
54. As a Judge, I want to be told I can't change a submitted Scorecard and must ask an Admin, so that I understand the one-shot rule.
55. As a Judge, I want a read-only "My Scorecards" list of everything I've submitted, with totals, so that I can stay consistent through the evening.
56. As a Judge, I want to be unable to see other Judges' Scorecards or the Results, so that my judging is independent.
57. As a Judge who also owns an Act, I want to be able to score it like any other Act, because a Scout is trustworthy.

### Admin: Acts

58. As an Admin, I want to see every Act in any state (Registered, Checked In, Performed, Withdrawn), with search, so that I have the full picture.
59. As an Admin, I want to edit any Act at any time, including after check-in, so that I can fix problems on the day.
60. As an Admin, I want to replace or remove any Act's Audio Track, so that I can handle last-minute audio changes after check-in.
61. As an Admin, I want to withdraw any Act at any time, so that I can handle no-shows.
62. As an Admin, I want to restore a Withdrawn Act to Registered with its original Stage Number, so that an accidental withdrawal can be undone.

### Admin: users and roles

63. As an Admin, I want to see every user in the system, so that I can manage who has which role.
64. As an Admin, I want to give an account the Staff, Judge, or Admin role, or remove its role, so that I can staff the show.
65. As an Admin, I want a warning, which I can override, when I give a role to an account that owns an active Act, so that I make that choice knowingly.
66. As an Admin, I want to reset a user's password to a temporary one, so that people who forget their password can get back in.
67. As an Admin, I want to delete a user's account, which withdraws any Act it owns, so that I can remove accounts without losing Stage Number history.
68. As the last Admin, I want to be prevented from removing my own Admin role or deleting my account, so that the system never ends up with no Admin.

### Admin: show settings and Categories

69. As an Admin, I want to turn Registration Open on and off, so that the site can be live before registration opens and after the show without accepting new Acts.
70. As an Admin, I want to add, rename, reorder, set the maximum of, mark as Bonus, and remove Categories, so that the judging criteria match this year's show.
71. As an Admin, I want a fresh deployment to come with last year's Categories already set up (Originality/Creativity, Entertainment Value, Audience Appeal, Skill Level, Aesthetic Appeal at 0–10, and Judge's Choice as a 0–5 Bonus Category), so that setup is optional.
72. As an Admin, I want Categories to lock automatically once the first Scorecard exists, so that every Scorecard is measured against the same Categories.

### Admin: Scorecards

73. As an Admin, I want to see every Scorecard for an Act, with each Category score, who it belongs to, who entered it, and when it was last edited, so that I can check and fix scoring.
74. As an Admin, I want to edit a Scorecard's scores, recording that I last edited it and when, so that I can correct a Judge's mistake and anyone can see it was touched.
75. As an Admin, I want to delete a Scorecard, so that the Judge's slot for that Act is free again, for example when it was entered for the wrong Act.
76. As an Admin, I want to score on behalf of a specific Judge by choosing them from a "Scoring for" list, so that an absent Judge's slot is filled and the Act isn't penalized under a summed score.
77. As an Admin, I want to be unable to submit a Scorecard as myself, so that Admins never inflate an Act's Act Score.

### Admin: Results

78. As an Admin, I want Results to rank all non-withdrawn Acts by Act Score, so that I can determine Placings and Finalists.
79. As an Admin, I want each Act on Results to show how many Scorecards it has against the size of the Judging Panel, with short Acts highlighted, so that I catch missing Scorecards before choosing Finalists.
80. As an Admin, I want tied Acts shown as tied rather than silently ordered, so that the show's team settles ties.
81. As an Admin, I want the top 5 on Results to include the Lead Performer's email and phone, so that the team can contact Finalists for the final night.
82. As the show's team, I want Results never to be shown publicly or to Judges or Staff, so that Placings aren't leaked.

### Audio

83. As the audio person (Staff or Admin), I want an Audio page listing every non-withdrawn Act with an Audio Track and when it was last uploaded, so that I can tell what's new or changed.
84. As the audio person, I want to download a single Audio Track, so that I can grab one late arrival.
85. As the audio person, I want to download all Audio Tracks as one zip, with each file named by zero-padded Stage Number and Lead Performer (e.g. "073 - Jamie R.mp3"), so that my laptop's folder sorts by number.
86. As the audio person, I want to download a zip of only the tracks uploaded or replaced since a time I choose, so that I can top up my laptop during the day.
87. As the show's team, I want Audio Tracks never to be publicly accessible, so that uploads aren't exposed.

### Operations

88. As the organizer, I want the whole stack to come up with Docker Compose on my home lab and join Nginx Proxy Manager's network without publishing ports, so that it fits my existing setup.
89. As the organizer, I want to run database migrations by hand with a one-off command, so that nothing changes the schema without me.
90. As the organizer, I want audio uploads up to about 100 MB to work behind Nginx Proxy Manager, so that large WAV files don't fail with confusing errors.
91. As the organizer, I want tearing down the deployment after the event to remove all personal data and audio, so that minors' data isn't kept longer than needed.

## Implementation Decisions

### Stack and deployment

- SvelteKit with TypeScript, using the Node adapter. Better Auth with email and password only. Drizzle ORM with drizzle-kit migrations. Postgres 17.
- Use SvelteKit **remote functions** (the experimental remote functions flag) and **async Svelte** (the experimental async compiler option), despite their experimental status (ADR 0003). Components `await` remote `query` calls directly, using `<svelte:boundary>` for pending and error states. Pin exact Svelte and SvelteKit versions, because experimental APIs can change between minor releases.
- Docker Compose services:
  - `app`: the SvelteKit server.
  - `db`: Postgres, on an internal network only.
  - `migrate`: a one-off service that runs drizzle-kit migrate. It sits behind a Compose profile so it never starts automatically, which keeps drizzle-kit out of the app image.
- Named volumes: `pg-data` and `audio-data`.
- `app` joins the existing Nginx Proxy Manager network (an external network) and publishes no host ports.
- Configuration comes from environment variables: database URL, Better Auth secret, `BETTER_AUTH_URL`, `ORIGIN`, `BODY_SIZE_LIMIT` (100M), `INITIAL_ADMIN_EMAIL`, and the audio directory. The public URL is supplied at deploy time; `ORIGIN` and `BETTER_AUTH_URL` must equal the public HTTPS URL.
- The deployment README documents the Nginx Proxy Manager proxy host setting `client_max_body_size 100M;` (Advanced tab). It also documents the deploy order (db up, run migrate, app up) and the teardown that removes the containers and both volumes after the event (ADR 0001).
- No outgoing email of any kind. No email verification.

### Module: show domain module (the main seam)

- One framework-agnostic TypeScript module holds every business rule and every permission check.
- Each operation takes an **actor** (the user id and role, or anonymous) and a database handle.
- Remote functions are the thin adapters in front of this module. Reads are `query` functions. User-facing forms are `form` functions with Standard Schema validation; this covers registration and Act edits including the Audio Track file, Scorecards, Categories, user management, and settings. One-click actions are `command` functions: check-in and undo, Send to Back, Mark Performed and undo, withdraw and restore, role changes, Registration Open, and Scorecard delete. Each adapter resolves the actor from the Better Auth session through the request event, calls the domain module, and maps domain errors. A command refreshes the queries it affects, for example the Running Order after a check-in.
- Route-level guards may exist for UX (redirects), but correctness never depends on them.
- Two exceptions stay outside remote functions because they aren't serializable data: Better Auth's handler is mounted in the server hooks, and Audio Track downloads (single files and the zips) are server endpoints that stream binary responses.
- The module throws or returns typed domain errors that adapters map to form errors or HTTP status codes: not permitted, Act locked, Registration closed, already has an Act, Categories Locked, duplicate Scorecard, last Admin, validation failure.
- Commands:
  - **Acts:** register Act; edit Act; withdraw Act; restore Act.
  - **Audio Tracks:** attach, replace, or remove an Audio Track reference.
  - **Check-in and backstage:** check in; undo check-in; Send to Back; Mark Performed; undo Performed.
  - **Scorecards:** submit Scorecard (as self, or on behalf of a Judge); edit Scorecard; delete Scorecard.
  - **Categories:** create, update, reorder, delete.
  - **Users:** set role; delete account.
  - **Settings:** set Registration Open.
- Queries:
  - my Act; check-in search; Running Order; Projector View rows (which carry only Stage Number, first name, last initial, and Unit); Backstage view
  - the Judge's dropdown (for self, or for a chosen Judge when Scoring on Behalf); My Scorecards
  - the Admin Act list; Scorecards for an Act; Results; the Audio list
  - the user list; Categories (with a locked flag); Registration Open

### Rules enforced by the domain module

- **Lead Performer edits.** The owning account can edit, withdraw, or change the Audio Track only while the Act is Registered (not Checked In, Performed, or Withdrawn) and Registration Open is on. Admins can edit at any time.
- **Registering.** Requires Registration Open, and allows at most one non-Withdrawn Act per owning account. Enforce this with a partial unique index on the owner where status is not Withdrawn.
- **Restoring.** Restoring a Withdrawn Act fails if its owning account already has another non-Withdrawn Act.
- **Stage Numbers.** Assigned from a Postgres sequence, so they never repeat. Gaps are acceptable, and numbers are never reassigned.
- **Act states.**
  - **Registered → Checked In:** Staff or Admin. Sets both `checked_in_at` and `queued_at` to now.
  - **Undo check-in:** returns the Act to Registered and clears both timestamps.
  - **Send to Back:** sets `queued_at` to now, with Act state unchanged.
  - **Mark Performed:** sets `performed_at` and removes the Act from the Running Order.
  - **Undo Performed:** returns the Act to Checked In with its existing `queued_at`, so it goes back to its previous position.
  - **Withdraw:** from any state, but Admin only once the Act is Checked In.
- **Running Order** is Checked In Acts ordered by `queued_at`, then Stage Number. **On Stage** is the first entry.
- **Judge's dropdown.** The On Stage Act plus Performed Acts, excluding Withdrawn Acts and Acts that Judge already has a Scorecard for. The On Stage Act comes first, then Performed Acts by most recent `performed_at`.
- **Submitting a Scorecard.**
  - The target must be On Stage or Performed.
  - The Scorecard always belongs to a Judge (an account with the Judge role).
  - A Judge may submit only for themselves. An Admin may submit only on behalf of a chosen Judge. The Admin is recorded as "entered by".
  - Enforce one Scorecard per (Act, Judge) with a unique constraint.
  - Every non-Bonus Category needs a whole-number score from 0 to its maximum. A blank Bonus Category is stored as 0.
  - Judges cannot edit or delete Scorecards. Admins can. An edit records "last edited by" and "last edited at".
- **Categories Locked** whenever at least one Scorecard exists. Deleting every Scorecard unlocks them. Categories are seeded with last year's set on first run.
- **Act Score** is the sum of Scorecard Totals across all of an Act's Scorecards.
- **Results** lists non-Withdrawn Acts. For each it shows Act Score, Scorecard count, and Judging Panel size (the current count of accounts with the Judge role), and flags any shortfall. Ties get equal rank. Email and phone are included for the top 5 positions; a tie at the cut-off includes every tied Act.
- **Roles.**
  - At most one role per account: Staff, Judge, Admin, or none.
  - Only Admins change roles.
  - The domain module returns a warning, which the Admin can override, when the target account owns a non-Withdrawn Act.
  - You can't remove the Admin role from, or delete, the last Admin account.
  - Removing the Judge role from an account that has Scorecards is blocked until an Admin deletes those Scorecards. This keeps the Judging Panel size and the Scorecard counts consistent.
- **Deleting an account** withdraws its Act and detaches the Act from the account. The Act is kept with no owner, so its Stage Number stays reserved.
- **Phone numbers** are accepted in common US formats (with or without +1, punctuation, or spaces), stored as 10 digits, and displayed as (555) 123-4567.
- **Unit number** is required unless the unit type is Other. The Projector View shows the Unit as "<Type> <Number>" and omits it for Other.

### Auth integration

- Better Auth handles email/password sign-up, sign-in, sessions, and password hashing.
- Role is an additional field on the Better Auth user that the client cannot set.
- A database hook on user creation sets the Admin role when the email matches `INITIAL_ADMIN_EMAIL` (case-insensitive).
- Admin account creation and Admin password reset run server-side through Better Auth's server API or password utilities, invoked from the domain module's user operations so the role rules apply.
- Do not expose Better Auth admin-plugin HTTP endpoints that could change roles or delete users, because they would bypass the last-Admin rule.

### Schema (Drizzle)

- **Better Auth tables** (user, session, account, verification), plus the role column on user.
- **Acts:** id, owner user id (nullable), Stage Number (unique, from a sequence), Lead Performer first and last name, email, phone, unit type (enum: Post, Crew, Ship, Troop, Other), unit number (nullable), Council, description (nullable), status (enum: registered, checked_in, performed, withdrawn), `checked_in_at`, `queued_at`, `performed_at`, `withdrawn_at`, created and updated timestamps. Partial unique index on owner where status is not withdrawn.
- **Performers:** Act id, position, first name, last name.
- **Audio Tracks:** Act id (unique), storage key, original filename, content type, size, `uploaded_at`.
- **Categories:** id, name, maximum score, Bonus flag, position.
- **Scorecards:** id, Act id, Judge user id, entered-by user id, created at, last-edited-by user id, last-edited-at. Unique on (Act id, Judge user id).
- **Scorecard scores:** Scorecard id, Category id, score.
- **Settings:** a single row with Registration Open.

### Module: audio storage (second seam)

- A small module with put, get (stream), delete, and list over a root directory: the `audio-data` volume, per ADR 0002.
- Files are stored as `<act id>/<uuid>.<ext>`. The original filename lives in the database. Stage-Number-based names are produced only when downloading.
- The upload adapter accepts common audio content types and extensions (mp3, m4a/aac, wav, ogg, flac) up to 100 MB. Replacing a track writes the new file before deleting the old one.
- "Download all" and "Download changed since <time>" stream a zip built on the fly, covering non-Withdrawn Acts only. Each file is named `NNN - First L.<ext>`, with a three-digit zero-padded Stage Number. These downloads, and single-file downloads, require Staff or Admin.

### UI and pages

- **Public:** sign up; sign in; Projector View.
- **Signed-in user with no role:** home page (registration form, the Act and its Stage Number with Edit and Withdraw while unlocked, a locked notice once Checked In, or a closed notice).
- **Staff and Admin:** Check-In, Backstage, Audio.
- **Judge and Admin:** Judging (an Admin sees a "Scoring for" Judge picker), My Scorecards (Judges only).
- **Admin:** Acts, Users, Categories, Settings (Registration Open), Results.
- Show-day pages (Projector View, Check-In, Backstage, the Judging dropdown, Audio list) refresh by polling every 3 seconds: a timer calls `.refresh()` on the page's remote queries. The Judging form state is never reset by a refresh. Only the dropdown's options query refreshes; the in-progress Scorecard form does not.
- The Projector View shows the On Stage Act prominently, the next ~10 Acts, and "+N more".

## Testing Decisions

- **What a good test is.** Tests exercise external behavior through the public interface of a seam: the domain module's commands and queries, or the storage module's operations. They assert on returned results, domain errors, and subsequent query results, never on internal SQL or private helpers. A test should still pass after any refactor that keeps behavior the same.
- **Seam 1, the show domain module.** Vitest integration tests against a real Postgres started with Testcontainers. The schema is created by running the real Drizzle migrations, and data is reset between tests. Small factories create actors (anonymous, a user with no role, Staff, Judge, Admin) and Acts in given states. Tests cover:
  - Registration: Registration Open, one Act per account, register again after withdrawal, restore conflicting with a new Act, Stage Numbers sequential and never reused.
  - Locking: Lead Performer edit and withdraw allowed only while Registered and Registration Open; Admins exempt.
  - Act states: check-in, undo check-in, Send to Back, Mark Performed and undo, withdraw, restore.
  - Running Order ordering, On Stage, and Projector View rows exposing only the permitted fields.
  - Check-in search matching Stage Number, Lead Performer name, Performer names, and unit number.
  - Judge's dropdown contents and ordering.
  - Scorecard rules: target state, one per Judge per Act, required vs Bonus Categories, ranges, Judges can't edit, Admins can't submit as themselves, Scoring on Behalf records "entered by", Admin edit stamps, delete frees the slot.
  - Categories Locked.
  - Results: summed Act Score, shortfall flags, ties, contact details only for the top 5 (including ties at the cut-off), Withdrawn Acts excluded.
  - Role rules: one role per account, warning when the account owns an Act, last Admin protection, Judge-role removal blocked while Scorecards exist, `INITIAL_ADMIN_EMAIL` promotion.
  - Account deletion withdrawing and detaching the Act.
  - Phone normalization and unit-number requirements.
  - Every permission boundary, by calling each command with each kind of actor.
- **Seam 2, the audio storage module.** Vitest tests against a temporary directory: put/get round-trip, delete, list, and replace leaving no orphaned file. Zip naming (`NNN - First L.ext`) and "changed since" filtering are tested at the level that produces the zip entries.
- **Remote functions** are deliberately thin and are not unit-tested. All behavior worth testing lives behind Seam 1.
- **No browser end-to-end tests** in this version. The UI is verified by hand.
- **Prior art:** none. The repo is greenfield, and these tests set the pattern.

## Out of Scope

- Running the final night in the app (no second check-in, Running Order, or judging round), and any Event, year, or Round concept (ADR 0001).
- Outgoing email of any kind: verification, self-service password reset, confirmations.
- Public Results, a winners display, or any awards-reveal screen.
- In-app audio playback.
- Object storage services such as MinIO, Garage, SeaweedFS, or RustFS (ADR 0002).
- Server-Sent Events and WebSockets.
- A full audit log of Scorecard edits (only a last-edited stamp).
- An Act name or title field.
- Pack as a unit type.
- Admins sitting on the Judging Panel; multiple roles per account.
- Automatic database migrations on container start.
- Browser end-to-end tests.

## Further Notes

- The data is minors' personal information at a Scouting event. Keep the Projector View limited to Stage Number, first name, last initial, and Unit. Never expose contact details outside Admin pages. Never serve Audio Tracks publicly.
- These decisions were made while writing the spec rather than explicitly during the grilling session. Revisit them if they're wrong:
  - Restoring an Act fails if its account already has another active Act.
  - Removing the Judge role is blocked while that Judge has Scorecards.
  - Undo Performed returns the Act to its previous queue position.
  - The top-5 contact list expands to include ties at the cut-off.
  - The accepted audio formats are mp3, m4a/aac, wav, ogg, and flac.
- Fair summed scoring depends on every Act receiving a Scorecard from every Judge. The Results completeness check, together with Scoring on Behalf, is the safeguard for that, so it should be prominent.
