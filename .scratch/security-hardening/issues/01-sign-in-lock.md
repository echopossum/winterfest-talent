# 01: Sign-in lock

**What to build:** After 5 failed sign-ins for one email within 15 minutes, that email is locked for 15 minutes, counted by email only and shared across serverless instances through Postgres. A locked email gets the same "Invalid email or password" error as a wrong password. A successful sign-in clears the count, and so does an Admin resetting that account's password. Covers spec section "Sign-in lock" in `.scratch/security-hardening/spec.md`.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] A new sign-in lock table (email primary key, failure count, window start, lock expiry) added by one Drizzle migration. Failures are recorded with one atomic upsert
- [ ] A Better Auth plugin inside `createAuth`: a before-hook on email sign-in refuses a locked email with Better Auth's own invalid-credentials error and status, without checking the password; an after-hook records invalid-credential failures and clears the record on success
- [ ] The key is the trimmed, lower-cased email
- [ ] `createAuth` accepts an optional `now` clock, defaulting to the real time
- [ ] The show module's `resetPassword` deletes the email's lock record in the same transaction that sets the password
- [ ] `createAuth` tests (prior art `initial-admin.test.ts`):
  - five wrong passwords lock the email, and the sixth attempt with the right password fails with the same error
  - four failures then a success clear the count
  - the lock expires 15 minutes after the 5th failure, and failures older than the window don't count
  - email case and spaces don't create separate counts
  - a lock doesn't affect other emails
- [ ] A test that `resetPassword` clears a lock, so the next sign-in with the new password succeeds
- [ ] `npm run verify` passes
