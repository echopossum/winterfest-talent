# 02: Initial Admin only when no Admin exists

**What to build:** Signing up with `INITIAL_ADMIN_EMAIL` makes the account an Admin only while the show has no Admin. Covers spec section "Initial Admin" in `.scratch/security-hardening/spec.md`.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The user-create hook, or `roleForNewAccount`, gives Admin only when the email matches (case-insensitive, as now) and no Admin exists
- [ ] The `INITIAL_ADMIN_EMAIL` description in the env schema says it applies only while the show has no Admin
- [ ] Tests in `initial-admin.test.ts`:
  - Admin on a database with no Admin
  - no role once any Admin exists
  - no role after the original Admin's account is deleted while another Admin exists
- [ ] `npm run verify` passes
