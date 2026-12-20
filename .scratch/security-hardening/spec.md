# Spec: Security hardening before registration opens

Status: ready-for-agent

Vocabulary follows `CONTEXT.md`, including the new term **Contact Details** added for this spec. Relevant ADRs: `docs/adr/0001-one-show-per-deployment.md` (the deployment holds minors' personal data and is torn down after the show), `docs/adr/0003-remote-functions-and-async-svelte.md` (remote functions are thin adapters; the show module holds every rule and permission check) and `docs/adr/0006-hosted-on-vercel-and-neon.md` (serverless: no shared memory between instances, so anything that must hold across requests lives in Postgres).

## Problem Statement

A security audit of the app (December 2026) found five weaknesses to close before registration opens on January 15:

1. **Sign-in can be guessed without limit.** The sign-in form calls Better Auth on the server, which skips Better Auth's rate limiter entirely, and that limiter only keeps counts in one serverless instance's memory anyway. Anyone can try passwords against an Admin's or Judge's account as fast as Vercel answers. Better Auth's own HTTP routes (`/api/auth/*`) are also served, though nothing in the app uses them, so they are a second, separately defended way in.
2. **The initial-admin email can be claimed by a stranger.** Email is never verified, so whoever signs up with the `INITIAL_ADMIN_EMAIL` address becomes an Admin. If that account is ever deleted while another Admin exists, anyone can sign up with the address again and get Admin.
3. **Staff and Judges receive Contact Details.** The Check-In, Backstage and Judging pages never show an Act's email or phone, but the data sent to the browser includes them (plus the owning account's id). The original spec says contact details must never leave Admin pages, and these are minors' details.
4. **The Media Links CSV can carry spreadsheet formulas.** A Lead Performer name or Council typed as `=HYPERLINK(...)` runs as a formula when the audio person opens the export in Excel or Sheets.
5. **Nothing bounds input size, and the browser gets no security headers.** One signed-up account can store a multi-megabyte description or thousands of Performers, which then load on Staff and Judge pages every few seconds. There is no Content-Security-Policy, and the Admin pages can be framed by another site.

## Solution

- **Sign-in lock.** After 5 failed sign-ins for one email within 15 minutes, that email is locked for 15 minutes. Counting is by email only, never by IP address: on show day every Judge and Staff member signs in from the same venue Wi-Fi. A successful sign-in clears the count; so does an Admin resetting that account's password. A locked-out person sees the same "Invalid email or password" message as any failed sign-in, so the lock reveals nothing about which accounts exist.
- **Better Auth's HTTP routes are no longer served.** The app's own sign-up, sign-in and sign-out forms are the only way in, so the lock covers every path.
- **The initial-admin email promotes only when no Admin exists.** Once any Admin exists, signing up with that email gives no role.
- **Contact Details stay Admin-only.** Staff and Judges receive only the Act fields their pages show. To reach an Act on show day, Staff ask an Admin.
- **The CSV export neutralises formulas.** A field starting with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'`, so spreadsheets show it as text. Stored data is unchanged.
- **Every text input has a maximum length** and an Act has at most 30 Performers, checked on the form (field errors inline) and enforced by the show module.
- **The browser enforces a strict Content-Security-Policy** from the start, forbids framing, and gets `nosniff` and referrer-policy headers.

## User Stories

1. As an Admin, I want repeated wrong passwords for my email to lock sign-in for that email, so that nobody can guess my password and take over the show.
2. As a Judge, I want the same protection on my account, so that nobody can sign in as me and enter Scorecards.
3. As a Staff member, I want the same protection on my account, so that nobody can sign in as me and move Acts through the Running Order.
4. As a Lead Performer, I want the same protection on my account, so that nobody can edit or withdraw my Act.
5. As a Judge signing in on the venue Wi-Fi alongside everyone else, I want the lock to count failures per email rather than per network, so that other people's typos never lock me out.
6. As a person who mistypes my password once or twice, I want a successful sign-in to clear my failure count, so that earlier mistakes don't add up toward a lock.
7. As a person who is locked out, I want the lock to expire on its own after 15 minutes, so that I can try again without needing anyone.
8. As an Admin, I want resetting an account's password to clear its lock at once, so that a Judge who is locked out mid-show (or deliberately locked out by someone else) can sign in straight away with the temporary password.
9. As a person who is locked out, I want to see the same message as for a wrong password, so that the app gives an attacker no hint about which emails have accounts.
10. As the show's organiser, I want failures counted only for sign-in attempts that actually fail, so that successful sign-ins never move anyone toward a lock.
11. As the show's organiser, I want the lock to hold across every serverless instance, so that spreading attempts across instances doesn't get around it.
12. As the show's organiser, I want the app's own forms to be the only way to sign up, sign in or sign out, so that no forgotten endpoint skips the lock.
13. As the show's organiser, I want the unused Better Auth endpoints (update profile, change password, direct sign-up and the rest) to stop answering, so that there is less to defend.
14. As a person who signs in, I want sign-in, sign-up and sign-out to keep working exactly as before, so that turning off those endpoints changes nothing for me.
15. As a signed-in person, I want my session to keep being recognised on every page, so that removing the endpoints doesn't sign me out.
16. As the show's organiser, I want the initial-admin email to make an account Admin only when the show has no Admin yet, so that a stranger can never claim Admin by signing up with that address later.
17. As the show's organiser setting up a fresh database, I want signing up with the initial-admin email to still make me Admin, so that bootstrapping works as it does today.
18. As an Admin, I want deleting the original Admin's account to leave its email harmless, so that re-registering it gives no role.
19. As a Lead Performer (often a Scout, or a parent registering one), I want my email and phone seen only by Admins and me, so that show-day volunteers and Judges never receive a minor's Contact Details.
20. As a Staff member checking Acts in, I want to see each Act's Stage Number, name, Unit, Council and Performers as today, so that the Check-In page works as before.
21. As a Staff member backstage, I want to see the On Stage, Up Next and recently Performed Acts as today, so that running the show is unchanged.
22. As a Judge, I want to see each scorable Act's Stage Number, name, status, Performers and description as today, so that judging is unchanged.
23. As a Staff member who can't find an Act at Check-In, I want to ask an Admin to contact them, so that there is still a way to reach the Act without volunteers holding Contact Details.
24. As an Admin, I want to keep seeing Contact Details on the Admin Act pages and Results, so that I can reach Acts and Finalists.
25. As a Lead Performer, I want to keep seeing my own Contact Details on my Act, so that I can check and correct them.
26. As the audio person, I want the Media Links CSV to open in a spreadsheet without running anything an Act typed, so that a malicious name can't trigger a link or formula on my laptop.
27. As the audio person, I want ordinary names, Units and Councils to appear in the CSV exactly as typed, so that the export stays readable.
28. As the audio person, I want Media Links themselves unchanged in the CSV, so that I can still paste them into a browser.
29. As a Lead Performer filling in the registration form, I want a clear message next to any field that is too long, so that I know what to shorten.
30. As a Lead Performer, I want limits roomy enough for real names (100 characters), Councils (50), unit numbers (10) and a short description (150), so that genuine entries always fit.
31. As a Lead Performer, I want to list up to 30 Performers, so that group Acts fit.
32. As an Admin editing an Act, I want the same limits and messages, so that Admin edits and Lead Performer edits follow one rule.
33. As an Admin creating an account, I want the name, email and temporary password checked against the same limits, so that no account carries oversized data.
34. As an Admin managing Categories, I want Category names limited to 100 characters, so that the Scorecard form stays usable.
35. As a person signing up, I want my name, email and password checked against the same limits, so that sign-up and Admin-created accounts follow one rule.
36. As a Staff member or Judge, I want the pages that refresh every few seconds to stay fast, so that one oversized Act can't slow the show.
37. As the show's organiser, I want the limits enforced by the server and not only by the form, so that a hand-crafted request can't get around them.
38. As an Admin, I want the Admin pages to refuse to load inside another site's frame, so that nobody can trick me into clicking a hidden Admin button.
39. As anyone using the app, I want the browser to refuse to run scripts the app didn't send, so that a slip in the app's output can't become a working attack.
40. As anyone using the app, I want every page (Projector View, Judging, Check-In, Backstage, Media Links, Admin pages and their dialogs, sign-in and sign-up) to look and work exactly as before under the new policy, so that the hardening breaks nothing on show day.
41. As anyone following a link out of the app (for example, an Act's Media Link), I want the app to send only its origin as the referrer, so that page addresses don't leak to other sites.

## Implementation Decisions

**Sign-in lock**

- The lock lives inside `createAuth`, as a small Better Auth plugin built in alongside the existing configuration, so every caller of `auth.api.signInEmail` (today, only the sign-in form) is covered. Better Auth runs plugin hooks on server-side `auth.api` calls, and an after-hook sees a failed sign-in as the returned error.
- A before-hook on email sign-in refuses a locked email by throwing the same error Better Auth throws for a wrong password ("Invalid email or password", same status), without checking the password. An after-hook records a failure when sign-in failed with invalid credentials, and clears the email's record when it succeeded.
- The key is the email, trimmed and lower-cased, matching how Better Auth and `createAccount` store emails. The policy is fixed: 5 failures within a 15-minute window lock the email for 15 minutes from the 5th failure. Failures older than the window don't count.
- State lives in a new Postgres table, the sign-in lock table: the email as primary key, the failure count, when the current window started, and when the lock expires (empty while unlocked). Updates are atomic (a single upsert), because two serverless instances can record failures at once. One Drizzle migration adds it.
- `createAuth` accepts an optional clock (`now`), defaulting to the real time, so tests can move time forward. Like `moveAct`'s `now`, it is never exposed outside the server.
- The show module's `resetPassword` deletes the lock record for the account's email, in the same transaction that sets the password and ends its sessions. The show module touches only the table and needs no knowledge of Better Auth.
- Better Auth's built-in rate limiter is left as it is. It never sees our form's calls, and its HTTP routes are no longer served.

**Better Auth HTTP routes**

- `hooks.server.ts` keeps reading the session into `locals` on every request but no longer passes requests to `svelteKitHandler`, so no `/api/auth/*` route is served and such requests get SvelteKit's 404.
- The `sveltekitCookies` plugin stays: it is what lets the server-side sign-in and sign-out set and clear the session cookie.
- Turning off these routes is a deliberate trade-off that would surprise someone who later adds Better Auth's browser client. The implementer may record it as a short ADR if they judge it worth one.

**Initial Admin**

- `roleForNewAccount` (or the user-create hook that calls it) also checks whether any Admin exists, and returns Admin only when none does. The email match stays case-insensitive.
- The `INITIAL_ADMIN_EMAIL` description in the env schema says it only applies while the show has no Admin.

**Contact Details**

- The show module's Staff and Judge operations (the Check-In search, the Running Order, Backstage, and the Judge's scorable Acts) return a Staff/Judge view of an Act, not a full Act row. The view carries only what those pages show: id, Stage Number, status, Lead Performer first and last name, unit type and number, Council, Performers, description, and the timestamps the pages use (Checked In time, queue position). It drops email, phone, the owning account's id and the Media Link fields.
- This replaces the current `withoutMediaLink` approach (drop named fields from a full row) with keeping only named fields, so a column added to Acts later stays private by default.
- Admin operations and the Lead Performer's own "my Act" view are unchanged.
- `CONTEXT.md` now defines **Contact Details** (an Act's email and phone; seen only by Admins and the owning account).

**CSV export**

- The CSV field encoder neutralises any field whose first character is `=`, `+`, `-`, `@`, a tab or a carriage return by putting `'` before it. It then applies the existing RFC 4180 quoting. This applies to every field, so it also covers any field added later. Media Links always start with `http`, so they pass unchanged.

**Input limits**

| Input | Limit |
| --- | --- |
| Lead Performer first and last name, each Performer's first and last name, account name | 100 characters |
| Council | 50 characters |
| Unit number | 10 characters |
| Description | 150 characters |
| Email (Act email, account email) | 254 characters |
| Performers per Act | 30 |
| Category name | 100 characters |
| Password (sign-up, Admin-created, Admin reset) | 128 characters |

- Limits are checked after trimming, in the shared validation rules: `actDetailsSchema` (so the registration and edit forms show field-level errors and the show module enforces them when it parses Act details), the Category validation, and the account checks in `createAccount` and `resetPassword`. The remote-function schemas for sign-up, account creation and Categories carry the same limits, so their forms show errors next to the field.
- Better Auth's own password-length settings are set to match (8 to 128).
- The database stays `text`. No migration is needed, and changing a limit later is a code change only.
- Registration has not opened yet, so no stored Act can exceed the new limits.

**Security headers**

- SvelteKit's built-in CSP is turned on in the `sveltekit()` options in the Vite config (this project has no `svelte.config.js`), in `auto` mode, enforced from the start:
  - `default-src 'self'`
  - `script-src 'self'` (SvelteKit adds its nonces or hashes)
  - `style-src 'self' 'unsafe-inline'` (the Projector View, the components and Svelte transitions use inline `style` attributes)
  - `img-src 'self' data:`
  - `font-src 'self'`
  - `connect-src 'self'`
  - `frame-ancestors 'none'`
  - `object-src 'none'`
  - `base-uri 'self'`
  - `form-action 'self'`
- `hooks.server.ts` adds `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` to every response.

## Testing Decisions

- Tests check behaviour through public interfaces against a real Postgres (Testcontainers), not internals. Assert what a caller sees (a role, a refused sign-in, the fields returned, the CSV text), never which table rows or helpers were touched, except where the stored state is itself the behaviour.
- **The show module** (operations called with an actor and the test database):
  - Check-In search, Running Order, Backstage and scorable Acts return no email, phone or owning-account id, and still return every field their pages show. Prior art: `check-in.test.ts`, `backstage.test.ts`, `scorecards.test.ts`.
  - `mediaLinksCsv` puts `'` before fields starting with each risky character and leaves ordinary fields and Media Links unchanged. Prior art: `media-links.test.ts`.
  - `registerAct` and `editAct` reject each over-limit field and a 31st Performer, and accept values exactly at each limit. `createCategory` and `updateCategory` do the same for the Category name; `createAccount` and `resetPassword` for name, email and password. Prior art: `register-act.test.ts`, `edit-and-withdraw-act.test.ts`, `categories.test.ts`, `account-admin.test.ts`.
  - `resetPassword` clears a locked email, so the next sign-in with the new password succeeds. This test drives sign-in through `createAuth`.
- **`createAuth` → `auth.api`** (prior art: `initial-admin.test.ts`, which builds an auth instance on the test database and calls `auth.api` directly):
  - Five wrong passwords lock the email. The sixth attempt fails even with the right password, with the same error as a wrong password.
  - Four failures and then a success clear the count, so four more failures still don't lock.
  - The lock expires 15 minutes after the 5th failure, and failures older than the window don't count (moving the injected clock).
  - Email case and surrounding spaces don't create separate counts.
  - A locked email doesn't affect other emails.
  - `INITIAL_ADMIN_EMAIL` gives Admin on a database with no Admin, and no role once any Admin exists, including after the original Admin's account is deleted.
- **Headers, CSP and the removed routes** have no automated test. Before merging, the implementer runs the app and checks in a real browser:
  - Every page loads and works with no CSP errors in the console: Projector View, home and my Act, sign-in, sign-up, Check-In, Backstage, Media Links (including the CSV download), Judging and My Scorecards, and every Admin page with its dialogs.
  - The response headers are present.
  - A request to `/api/auth/sign-in/email` returns 404.
- Every Svelte change goes through the Svelte MCP autofixer until clean, and `npm run verify` passes.

## Out of Scope

- Email verification, password-reset-by-email, and any outgoing email (the app sends none, by design).
- Per-IP rate limiting, CAPTCHA, or locks that need a person to undo them beyond an Admin password reset.
- A self-service "change my password" form. It can come back later as the app's own form behind the same checks.
- Hiding whether an email is already registered at sign-up. Open sign-up necessarily reveals it.
- Report-only CSP, or a CSP violation reporting endpoint.
- Dependency changes. The `tar` (via `@sveltejs/adapter-vercel`) and esbuild (via `drizzle-kit`) audit warnings stay accepted until the post-show upgrade pass.
- Any change to what Admins or the owning account can see.

## Further Notes

- Target: merged and deployed before registration opens on January 15, 2027, which is also when the dependency freeze starts. Nothing here changes a dependency.
- The lock gives a deliberate tool for locking someone out (5 wrong guesses at a known email), which an Admin undoes by resetting that account's password. On show day an Admin should be on hand for that.
