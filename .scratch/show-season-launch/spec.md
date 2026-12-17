# Spec: Show-season launch: Media Link, hosted on Vercel and Neon, restyle

Status: ready-for-agent

Vocabulary follows `CONTEXT.md` (Media Link, Registration Open and Projector View were updated with this spec). Relevant ADRs: `0001-one-show-per-deployment`, `0002-audio-tracks-on-a-docker-volume` (superseded), `0003-remote-functions-and-async-svelte`, `0004-act-lifecycle-one-module-show-wide-lock`, `0005-scorecard-writes-share-the-categories-lock`, and `0006-hosted-on-vercel-and-neon` (introduced with this spec). The visual reference for the Projector View is the approved mockup, "Projector View mockup" (claude.ai artifact `MJAuC4QUyWqsZP8n9NbuqP`).

The work lands in three steps, in this order, each passing `npm run verify` before the next starts:

1. **Media Link and Registration Open.** Comes first because it deletes the upload code that step 2 would otherwise have to port.
2. **Hosted on Vercel and Neon.**
3. **Restyle.**

## Problem Statement

The show's team has tested the app end to end and is getting it ready for the 2027 Winterfest (registration opens in early to mid January; the show is February 26–28). Four things stand in the way.

**Show day can't depend on a home internet connection.** The app runs on a self-hosted Docker stack on the organiser's home network. If that connection drops on show day, check-in, backstage, judging and the projector all stop. The site only has to be live for about two months, for about 100 Acts at most, and the team wants it on free hosting.

**The app holds media it doesn't need to hold.** Acts upload Audio Tracks of up to 100 MB, stored on a Docker volume and downloaded as zips by the audio person. Acts already keep their media on YouTube or Google Drive, so the team only needs a link. Uploads also can't work on serverless hosting without adding object storage.

**Closing registration locks Acts out of their own details.** The team plans to close registration for a while if the show fills up, then reopen it on show night for walk-up Acts. Today, turning Registration Open off also stops every Lead Performer from editing or withdrawing their Act, so nobody can fix a typo or add a Media Link during that stretch.

**The app looks unfinished.** Pages are plain HTML with a few scoped styles. Admin lists are hard to scan as the number of Acts grows. The projector, the most public screen in the show, is a plain list on a black background.

## Solution

1. **Media Link.** Each Act may give one Media Link, a web address entered on the registration and edit forms like any other detail. The app never fetches or stores the media. Staff and Admins get a Media Links page listing every Act's link and when it last changed, with a CSV export, so the audio person can fetch media before the show and spot links changed since their last pass. All Audio Track features are removed.
2. **Registration Open stops only new Acts.** While Registration Open is off, nobody can register a new Act. A Lead Performer can still edit and withdraw their own Act until it is Checked In.
3. **Hosted on Vercel and Neon.** The app runs on Vercel at `talent.bsawinterfest.show`, with its database on Neon's free Postgres. Behaviour is unchanged.
   - **Local development** still runs against a Postgres container on the organiser's machine.
   - **Testing online:** a separate preview database lets the team try changes online without touching show data.
   - **Migrations:** a deploy is refused if the database is missing a migration, so a forgotten step can't take the live site down.
4. **Restyle.** Every page is restyled in a dark theme built from Catppuccin Mocha and the Winterfest roundel's colors, using shadcn-svelte components.
   - **Data tables:** Admin lists become sortable, filterable tables whose rows expand to show an Act's details.
   - **Projector View:** becomes a show-quality screen:
     - a large On Stage card and the next three Acts;
     - the Winterfest roundel;
     - light snowfall;
     - while Registration Open is on, a QR code inviting walk-up Acts to register.

## User Stories

### Media Link

1. As a Lead Performer, I want to give a link to my performance media when I register, so that the show's audio person can get it without me emailing a file.
2. As a Lead Performer, I want to paste a YouTube link, so that I can point to media that's already online.
3. As a Lead Performer, I want to paste a Google Drive link, so that I can share my own recording.
4. As a Lead Performer, I want to register without a Media Link, so that I can sign up now and add media later, or perform without any.
5. As a Lead Performer, I want to add, change or remove my Media Link while my Act is Registered, so that I can fix a wrong link before the show.
6. As a Lead Performer, I want a clear error when what I typed isn't a full web address, so that I don't submit a link the audio person can't open.
7. As a Lead Performer, I want to see my current Media Link on my Act and open it, so that I can check it's the right one.
8. As a Lead Performer, I want my Media Link to lock with the rest of my Act once I'm Checked In, so that the audio person's prepared media doesn't change underneath them.
9. As an Admin, I want to set or change any Act's Media Link at any time, so that I can fix a link for an Act on show day.
10. As an Admin, I want to see each Act's Media Link in the Admin Acts list and on the Act's detail page, so that I can check who has supplied media.
11. As the audio person (Staff), I want one page listing every Act's Media Link with its Stage Number, Lead Performer and Unit, so that I can fetch all the media to my laptop before the show.
12. As the audio person, I want to see when each Media Link last changed, so that I only re-fetch media that changed since my last pass.
13. As the audio person, I want to sort the list by when links changed, newest first, so that recent changes are at the top.
14. As the audio person, I want to sort the list by Stage Number, so that it matches how Acts are called to the stage.
15. As the audio person, I want to open a Media Link in a new tab, so that I keep my place in the list.
16. As the audio person, I want to export the list as CSV, so that I can work from it offline on the sound laptop.
17. As the audio person, I want Withdrawn Acts and Acts without a Media Link left out of the list, so that I only see media I may need.
18. As an Admin, I want the Media Links page available to me as well as to Staff, so that I can cover for the audio person.
19. As a Judge, I want nothing about media in my screens, so that judging stays focused on scoring.
20. As a member of the public watching the projector, I should never see an Act's Media Link, so that Acts' private links stay private.
21. As the show's team, I want the app to store no media files, so that there's nothing to back up, host or delete after the show.

### Registration Open

22. As an Admin, I want to close registration when the show is full, so that no more Acts sign up than we can fit.
23. As an Admin, I want to reopen registration on show night, so that walk-up Acts can register at the venue.
24. As a Lead Performer, I want to edit my Act while registration is closed, so that I can fix my details or add my Media Link.
25. As a Lead Performer, I want to withdraw my Act while registration is closed, so that I can free my slot if I can't come.
26. As a visitor, I want a clear message that registration is closed when I try to register, so that I know to come back later.
27. As an Admin, I want the Registration Open setting to say it controls only new registrations, so that I know closing it doesn't lock existing Acts.
28. As a Lead Performer whose Act is Checked In, I want my Act to stay locked whether registration is open or closed, so that check-in still means my details are final.

### Hosting

29. As the show's team, I want the app hosted somewhere that doesn't depend on the organiser's home internet, so that show day can't be taken down by a home outage.
30. As a visitor, I want the site at `talent.bsawinterfest.show`, so that the address is easy to share and matches the event.
31. As the show's team, I want the hosting to stay within free tiers for the two months the site is live, so that the show costs nothing to run.
32. As a visitor, I want the site to answer even after a quiet week, so that registration doesn't go down while nobody is using it.
33. As the developer, I want to run everything locally against a Postgres container on my machine, so that I can test changes before deploying.
34. As the developer, I want the automated tests to keep running against Postgres containers, so that they match production's database.
35. As the developer, I want preview deployments to use a separate preview database, so that I can test online without touching real registrations.
36. As the developer, I want a deploy to fail if the database is missing a migration, so that I can't ship code that expects tables that don't exist yet.
37. As the developer, I want that failure to tell me which database to migrate and how, so that I can fix it quickly.
38. As the developer, I want migrations to run only when I run them, so that a preview deploy never changes a database by itself.
39. As the developer, I want a short deploy checklist in the README, so that I don't forget a step when the show is close.
40. As the developer, I want Docker kept only for the local database, so that there's no leftover self-hosting setup to maintain.
41. As a Judge or Staff member, I want sign-in to keep working on the new address, so that I can use the app on show day without problems.
42. As an Admin, I want the first Admin account to still be granted from the configured email, so that a fresh deployment can be set up.
43. As the projector operator, I want the Projector View to keep updating every few seconds on the new hosting, so that the screen stays current without a refresh.
44. As the show's team, I want check-in, backstage moves and Scorecards to stay just as safe against conflicting clicks as before, so that moving hosts doesn't bring back race conditions.

### Restyle

45. As any visitor, I want the site to look modern and consistent, so that it feels trustworthy and is pleasant to use.
46. As any visitor, I want a dark theme in Winterfest colors, so that the app feels like part of the event.
47. As a visitor on a phone, I want every page to work at phone width, so that I can register and Staff can check in from a phone.
48. As an Admin, I want the Admin Acts list as a table I can sort by Stage Number, name, Unit or status, so that I can find Acts quickly.
49. As an Admin, I want to filter the Admin Acts table by typing, so that I can jump to one Act among many.
50. As an Admin, I want to expand an Act's row to see its Performers, Unit and Council, contact details and Media Link, so that I can check details without leaving the list.
51. As an Admin, I want the Users list as a sortable, filterable table, so that I can grant and revoke roles quickly.
52. As an Admin, I want Results as a table whose rows expand to show each Judge's Scorecard Total, so that I can check missing Scorecards before choosing Finalists.
53. As a Staff member at the check-in desk, I want a searchable table of Acts, so that I can find and check in an Act within seconds.
54. As a Staff member at the check-in desk, I want to expand a row to confirm Performers and Unit, so that I check in the right Act.
55. As the audio person, I want the Media Links page as a sortable table, so that it matches the rest of the app.
56. As a Staff member backstage, I want clear, large controls for Performed and Send to Back, so that I don't tap the wrong button in a dark wing.
57. As a Judge, I want the scoring form to be clear and easy to tap on a phone, so that I can score quickly between Acts.
58. As any user, I want destructive actions (withdraw, delete, revoke) in a distinct warning color with confirmation, so that I don't do them by accident.
59. As an audience member, I want the projector to show who is On Stage in very large type, so that I can read it from the back of the room.
60. As an audience member, I want the projector to show the next three Acts, with the next one marked "On deck", so that I know who's coming up.
61. As an Act waiting to perform, I want to see how many more Acts are checked in after the ones shown, so that I can judge how long I have.
62. As an audience member, I want the projector to change smoothly when an Act finishes, so that the screen feels like part of the show.
63. As a would-be walk-up Act, I want the projector to show a QR code and the site address while registration is open, so that I can register from my seat.
64. As the show's team, I want that invitation to disappear when registration closes, so that we don't invite Acts we can't fit.
65. As an audience member who is sensitive to motion, I want the projector's snowfall and transitions to stop when my device asks for reduced motion, so that the screen doesn't bother me.
66. As the show's team, I want the projector to carry the official Winterfest roundel, so that it's clearly a Winterfest event.
67. As an audience member, I want the projector to show only each Act's Stage Number, first name with last initial, and Unit, so that performers' privacy is respected.

## Implementation Decisions

### Step 1: Media Link and Registration Open

- **Schema.** Two nullable columns on Acts: the Media Link (text) and the Media Link's changed-at time (timestamp with time zone). One migration adds them and drops the Audio Tracks table. No data is carried over; there is no production data.
- **Changed-at rule.** Any write that changes the stored Media Link (set, replaced, or cleared) sets the changed-at time. A write that leaves the value as it was leaves the changed-at time alone.
- **Validation.**
  - The value is trimmed, and blank means no Media Link.
  - Otherwise it must parse as an absolute `http:` or `https:` URL, at most 2048 characters. Any site is allowed.
  - Anything else is a `validation_failure` with the message "Enter a full web address starting with https://".
- **Part of Act details.** The Media Link is a field of the Act details schema. Register, owner edit and Admin edit save it under their existing rules, so the owner can change it only while the Act is Registered and an Admin can change it at any time. There are no separate attach, replace or remove commands.
- **Who can see it.**
  - The Lead Performer, on My Act.
  - Admins, in the Admin Acts list and the Act detail page.
  - Staff and Admins, on the Media Links page.

  It is never returned to the Projector View or to Judges. Wherever it is shown, it is a link that opens in a new tab with `rel="noopener noreferrer"`.
- **Media Links listing (show module).**
  - **Rows:** one per non-Withdrawn Act that has a Media Link, with Stage Number, Lead Performer's full name, Unit label, Council, Media Link, and changed-at time.
  - **Permission:** the same area permission as today's Audio page.
  - **Order:** sorted by Stage Number. The page can re-sort by changed-at time, newest first.
- **CSV export (show module).**
  - Built in the show module and returned as text. The endpoint only adds download headers and the permission check.
  - Columns: Stage Number, Lead Performer, Unit, Council, Media Link, Changed At (ISO 8601).
  - RFC 4180 quoting, with rows sorted by Stage Number.
- **Pages.** The Media Links page replaces the Audio page under the Staff area, and the Staff home links to it.
- **Removed:**
  - Code: the audio storage module, the Audio Track, upload and download domain code and their tests, the Audio page and its single, all-files and changed-since download endpoints and their endpoint test, the replace and remove audio remote functions, and the file inputs.
  - Configuration: the `AUDIO_DIR` setting, the request body size limit, and the audio volume.
  - Docs and dependencies: the README note about upload size, and the zip dependency.
- **Registration Open.**
  - The owner's edit and withdraw depend only on the Act being Registered. The "registration closed" block is removed from them and from what My Act reports as a lock.
  - Registering a new Act is still refused with `registration_closed`.
  - The Admin settings copy says the switch controls new registrations only.

### Step 2: Hosted on Vercel and Neon (ADR 0006)

- **Adapter.** SvelteKit's Vercel adapter replaces the Node adapter, using the Node.js serverless runtime (not Edge). Functions are pinned to the US-East region, alongside the Neon database in US-East.
- **Database driver.**
  - The app keeps Drizzle with the existing `postgres` driver.
  - At runtime it uses Neon's pooled connection string, with prepared statements disabled (the pooler runs in transaction mode) and a small per-instance connection limit.
  - The advisory locks the app takes last only for one transaction (ADRs 0004 and 0005), so they work through the pooler unchanged.
  - Postgres error-code handling is unchanged.
- **Environments.**
  - One Neon project with two branches: `main` for production and `preview` for all Vercel preview deployments (one shared branch, not a branch per pull request).
  - Local development and tests use the local Postgres container, and the Compose file keeps only the database service.
  - The Dockerfile, the app and migrate services, and the external proxy network are deleted.
- **Configuration.**
  - The database connection string comes from the Vercel–Neon integration.
  - The auth secret, the initial Admin email, and the public URL are set per environment. Production's public URL is `https://talent.bsawinterfest.show`, and previews derive theirs from the deployment URL so sign-in works there.
  - The build-time origin argument the Node adapter needed is removed.
- **Migration check (new module).**
  - Given a database connection string, it reports whether every migration in the repo's Drizzle journal is recorded as applied in that database. If not, it names the missing migrations.
  - A build step runs it, read-only, against the target environment's direct (unpooled) connection string. It fails the build with "Run `npm run db:migrate` against the <environment> database first" when anything is missing.
  - It never applies migrations. Migrations are run by hand with `npm run db:migrate` against the direct connection string.
- **Live updates.** Pages that refresh keep polling (the Projector View every 3 seconds), with no long-lived connections.
- **README.** The self-hosting section is replaced by:
  - local setup (start the database container, migrate, run the dev server);
  - a deploy checklist: migrate the target Neon branch, push, check the preview, promote, and check the custom domain;
  - a note that Vercel's Hobby plan is for non-commercial use, which this volunteer event is.
- **ADR 0001** stays in force: after the event, the Vercel project and the Neon project are deleted.

### Step 3: Restyle

- **Foundation.**
  - Tailwind CSS v4 and shadcn-svelte (bits-ui), with the generated components living in the app's component library.
  - The scoped style blocks in pages are replaced by Tailwind classes and the shared components.
  - All Svelte changes go through `svelte-autofixer` until clean.
- **Theme.** Dark only, with no light mode and no toggle. Catppuccin Mocha and the Winterfest roundel's palette map onto shadcn's theme variables:

  | Role | Color |
  | --- | --- |
  | Background | `#1e1e2e` |
  | Cards and table rows | `#181825` / `#313244` |
  | Borders | `#313244` / `#45475a` |
  | Body text | `#cdd6f4` |
  | Muted text | `#a6adc8` |
  | Primary and focus ring | ice blue `#a2c8db` |
  | Secondary blues | `#559fbf`, `#0059a0`, `#002652` (roundel gradient) |
  | Destructive | roundel maroon, lifted for dark (about `#c4485a`) |
  | Small "On deck" and "changed" badges | Catppuccin Yellow `#f9e2af` |

  Text meets 4.5:1 contrast.
- **Typography.** Montserrat, self-hosted (not loaded from Google Fonts at runtime). Headings are ExtraBold, in capitals with wide letter-spacing. No other display fonts.
- **Logo.** The official white Winterfest roundel, supplied by the show's team as a static asset, appears in the site header and on the Projector View. No other BSA or Venturing marks are used.
- **Data tables.** The shadcn-svelte data-table pattern (TanStack Table), with column sorting, a text filter, and rows that expand to show details. Used on:

  | Page | Expanded row shows |
  | --- | --- |
  | Admin Acts | Performers, Unit and Council, contact details, Media Link, status history timestamps, link to detail and edit |
  | Users | Role controls |
  | Results | Each Judge's Scorecard Total and missing Scorecards |
  | Check-In | Performers and Unit |
  | Media Links | No expansion; sorting by Stage Number and changed-at |

  Tables scroll horizontally inside their box at phone width.
- **Other pages** (sign-in, sign-up, register and edit forms, My Act, Backstage, Judging, Categories, Settings, Admin Act detail) use shadcn form controls, cards, badges, and confirmation dialogs for destructive actions. Backstage and Judging controls are at least 44 px tall.
- **Projector View** follows the approved mockup.
  - **Layout:**
    - Header: the roundel, "WINTERFEST TALENT SHOW", "RUNNING ORDER", and a pulsing "LIVE" marker.
    - On Stage: a large card with a very large Stage Number, the name and Unit, a border in the roundel's blue gradient, and a soft pulsing glow.
    - Up Next: the next three Acts as cards, the first marked "ON DECK", then "+N more checked in".
    - With no Acts waiting, an empty state.
  - **Motion:**
    - When the On Stage Act changes, the card fades up and the Up Next list slides up.
    - A light snowfall runs in the background.
    - All motion stops under `prefers-reduced-motion`.
  - **Registration invitation:** while Registration Open is on, a side panel reads "WANT TO PERFORM? Walk-up Acts welcome tonight. Scan to register." It shows a QR code for the site's public address and the address in text.
  - **Data changes:**
    - The Projector View data gains a registration-open flag and the public registration URL.
    - The number of Up Next Acts returned becomes 3, down from 10.
    - Each Act still carries only Stage Number, first name with last initial, and Unit.
    - The QR code is rendered as SVG from the public URL.

## Testing Decisions

- **What makes a good test:** it asserts behaviour visible through a public interface (returned rows, error codes, CSV text, what a role may see), never query shape, lock calls or markup. Tests reach states only through real commands and moves (ADR 0004), not by inserting rows.
- **Test boundary 1: the show module's public interface, against Postgres test containers.** Prior art: the act lifecycle, scorecards, check-in, backstage and permissions tests.
  - **Media Link:**
    - Valid http/https addresses are accepted. `ftp:`, relative, `javascript:` and over-length values are rejected with `validation_failure`.
    - Blank clears the link.
    - The changed-at time moves on set, replace and clear, and not on an unrelated edit.
    - The owner is refused after Check-In; an Admin may change it any time.
    - It never appears in the Projector View or the Judging data.
  - **Media Links listing:**
    - Leaves out Withdrawn and link-less Acts.
    - Ordering.
    - Refused for Judges and accounts with no role.
  - **CSV:**
    - The header row.
    - Quoting of commas, quotes and newlines in names.
    - Same rows as the listing.
  - **Registration Open off:**
    - Registering is refused with `registration_closed`.
    - Owner edit and withdraw of a Registered Act succeed.
    - Owner edit after Check-In is still refused with `act_locked`.
  - **Projector View:**
    - The registration-open flag follows the setting.
    - At most 3 Up Next, with the correct "more" count.
    - Rows carry only the permitted fields.
  - Tests that expect Audio Tracks, or expect `registration_closed` on edit or withdraw, are deleted or updated.
- **Test boundary 2: the migration check module, against a Postgres test container.**
  - Fully migrated database: reports up to date.
  - Database missing the latest migration: reports that migration by name.
  - Empty database: reports all migrations as missing.
  - The check never changes the database.
- **Test boundary 3: pure display helpers, with no database.** Prior art: the existing act display tests. Any new formatting used by the tables or the projector (for example the changed-at display) is tested here.
- **Not unit-tested:**
  - **Restyle:** pages, components and theming are verified by `svelte-check`, `svelte-autofixer`, and a manual walkthrough against the mockup.
  - **Hosting setup** (adapter, pooling, environment variables, domain): verified by deploying to the Neon `preview` branch and following the README checklist.

## Out of Scope

- Supporting Turso/SQLite, or Supabase (ADR 0006).
- Offline mode. The venue has a dedicated wired internet connection.
- Fetching, previewing, or checking that Media Links work, or limiting which sites they can point to.
- Object storage or any stored media files.
- Automatic closing of registration at a capacity limit. Registration Open stays a manual switch.
- A light theme or theme toggle, or Catppuccin theme variants.
- A recolored "dark-mode" roundel (the team supplies the official white version), and any BSA or Venturing marks.
- Per-pull-request database branches, or running migrations automatically on deploy.
- Server-sent events or websockets for live updates.
- Email delivery (verification and password reset stay off, as today).
- Changes to the Act lifecycle, Scorecards, Categories or Results rules beyond what is listed here.

## Further Notes

- **Free tiers.** About 100 Acts, a handful of Judges and Staff, and polling projector and Staff pages on one show night use a small fraction of Vercel Hobby's monthly limits (about 1M function invocations and 100 GB of data transfer) and of Neon's free storage and compute. Neon suspends compute when idle and wakes on the next request, adding a short delay to the first request rather than needing anyone to resume it by hand.
- **Deadline.** Step 2 should be live on `talent.bsawinterfest.show` before registration opens in early to mid January 2027. Step 3 can follow, but should be finished well before February 26.
- **Logo file.** A placeholder white roundel (traced from the color roundel) is in the repo as the static asset `winterfest-roundel-white.png`. The show's team will replace it with the official white file under the same name; no code change should be needed.
- **The earlier spec.** `.scratch/media-link/` (spec and three issues) is folded into this spec and removed.
