# 07: Code review fixes

**What to build:** Fix the findings from the code review of the `security-hardening` branch (tickets 01–06). Spec: `.scratch/security-hardening/spec.md`.

**Blocked by:** 01–06

**Status:** ready-for-agent

Spec:
- [ ] A 31st Performer shows an inline message on the Act form (the `performers` array issue is rendered; today nothing renders it), and "+ Add performer" stops offering a row past 30. Spec: "checked on the form (field errors inline)"
- [ ] The Staff/Judge Act view drops `queuedAt` and `performedAt`: no Staff or Judging page reads them (spec: "the timestamps the pages use")

Standards:
- [ ] Email normalisation (trim + lower-case) lives in one exported helper used by the sign-in lock key, `resetPassword`'s lock delete, `roleForNewAccount` and `createAccount`, so the lock key and the reset can never drift apart
- [ ] Length checks share helpers in the limits module: one valibot helper for "max N characters" (limit passed once) used by the remote schemas and `actDetailsSchema`, and one domain assertion used by `categories.ts` and `users.ts`
- [ ] The password schema is defined once and shared by sign-up and Admin account creation, with its minimum-length message derived from the constant (no literal "8")
- [ ] `categories.remote.ts` uses the existing `show.*` import, not a second named import from the same module
- [ ] Rename the Staff/Judge Act view type and function so the name covers both roles (for example `ShowDayActView` / `toShowDayActView`); keep `minPasswordLength` alongside the other limits consistently
- [ ] `hooks.server.ts` splits the session lookup and the security headers into two handles joined with `sequence`
- [ ] The sign-in lock reads the email from the request body with a small valibot parse instead of double casts
- [ ] Svelte changes pass `svelte-autofixer`
- [ ] `npm run verify` passes

Not changing: Admin account creation and password reset stay `command`s (their error display predates this spec).
