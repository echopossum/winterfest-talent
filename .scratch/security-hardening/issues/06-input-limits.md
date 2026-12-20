# 06: Input limits

**What to build:** Every text input has a maximum length and an Act has at most 30 Performers, enforced by the show module and shown as field errors on the forms. Covers spec section "Input limits" in `.scratch/security-hardening/spec.md`.

**Blocked by:** 01 (Sign-in lock), 02 (Initial Admin only when no Admin exists). Both touch `createAuth` and the account operations.

**Status:** ready-for-agent

- [ ] The limits from the spec's table, checked after trimming, in `actDetailsSchema`, the Category validation, and the account checks in `createAccount` and `resetPassword`
- [ ] The remote-function schemas for sign-up, account creation, password reset and Categories carry the same limits, so the forms show errors next to the field
- [ ] Better Auth's password length is set to 8–128
- [ ] Tests (prior art `register-act.test.ts`, `edit-and-withdraw-act.test.ts`, `categories.test.ts`, `account-admin.test.ts`) reject each over-limit field and a 31st Performer, and accept values exactly at each limit
- [ ] Any Svelte change passes `svelte-autofixer`
- [ ] `npm run verify` passes
