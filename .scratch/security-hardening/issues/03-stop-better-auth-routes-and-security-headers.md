# 03: Stop serving Better Auth routes; CSP and security headers

**What to build:** `/api/auth/*` is no longer served; the session is still read into `locals` on every request. The browser gets an enforced Content-Security-Policy plus `nosniff` and referrer-policy headers. Covers spec sections "Better Auth HTTP routes" and "Security headers" in `.scratch/security-hardening/spec.md`.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] `hooks.server.ts` keeps the session lookup and drops `svelteKitHandler`; the `sveltekitCookies` plugin stays
- [ ] SvelteKit CSP in `auto` mode, enforced, with exactly the directives in the spec, set in the `sveltekit()` options in `vite.config.ts`
- [ ] `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on every response
- [ ] Optional, at your judgment: a short ADR recording that Better Auth's HTTP routes are off
- [ ] Browser check (run the app): sign-up, sign-in and sign-out work; every page in the spec's list loads and works with no CSP errors in the console; headers present; `/api/auth/sign-in/email` returns 404. If you can't drive a browser, say exactly what you could and couldn't check
- [ ] `npm run verify` passes
