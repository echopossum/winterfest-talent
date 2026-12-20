# 04: Contact Details stay Admin-only

**What to build:** The Staff and Judge operations (Check-In search, Running Order, Backstage, the Judge's scorable Acts) return an allowlisted Staff/Judge view of an Act, never email, phone, owning account id or Media Link fields. It replaces the `withoutMediaLink` deny-list. Covers spec section "Contact Details" in `.scratch/security-hardening/spec.md`; see **Contact Details** in `CONTEXT.md`.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] One Staff/Judge Act view keeps only named fields: id, Stage Number, status, Lead Performer first and last name, unit type and number, Council, Performers, description, and the timestamps/position the pages use
- [ ] Check-In search, Running Order, Backstage and scorable Acts return it; Admin operations and the Lead Performer's own Act are unchanged
- [ ] The Check-In, Backstage and Judging pages still show everything they show today
- [ ] Tests (prior art `check-in.test.ts`, `backstage.test.ts`, `scorecards.test.ts`) assert that no email, phone or owner id is returned, and that every displayed field is
- [ ] Any Svelte change passes `svelte-autofixer`
- [ ] `npm run verify` passes
