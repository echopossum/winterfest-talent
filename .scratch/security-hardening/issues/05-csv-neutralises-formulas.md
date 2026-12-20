# 05: Media Links CSV neutralises formulas

**What to build:** Any CSV field starting with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'` before the existing RFC 4180 quoting. Covers spec section "CSV export" in `.scratch/security-hardening/spec.md`.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The CSV field encoder applies the prefix to every field
- [ ] `media-links.test.ts` covers each risky first character (including a field that also needs quoting), ordinary fields unchanged, Media Links unchanged
- [ ] `npm run verify` passes
