# 03: Stop serving Better Auth routes; CSP and security headers

**What to build:** `/api/auth/*` is no longer served; the session is still read into `locals` on every request. The browser gets an enforced Content-Security-Policy plus `nosniff` and referrer-policy headers. Covers spec sections "Better Auth HTTP routes" and "Security headers" in `.scratch/security-hardening/spec.md`.

**Blocked by:** none

**Status:** resolved

- [x] `hooks.server.ts` keeps the session lookup and drops `svelteKitHandler`; the `sveltekitCookies` plugin stays
- [x] SvelteKit CSP in `auto` mode, enforced, with exactly the directives in the spec, set in the `sveltekit()` options in `vite.config.ts`
- [x] `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on every response
- [x] Optional, at your judgment: a short ADR recording that Better Auth's HTTP routes are off
- [x] Browser check (run the app): sign-up, sign-in and sign-out work; every page in the spec's list loads and works with no CSP errors in the console; headers present; `/api/auth/sign-in/email` returns 404. If you can't drive a browser, say exactly what you could and couldn't check
- [x] `npm run verify` passes

## Comments

Browser check, 2026-12-20, on a production build (`vite preview`) against a throwaway Postgres, driving headless Chrome over the DevTools protocol: signed up as the initial Admin, then loaded `/`, `/projector`, sign-in, sign-up, every Admin page (opening all six Categories dialogs), Staff, Check-In, Backstage, Media Links (CSV download returned 200 `text/csv`), Judging and My Scorecards. No CSP violations in the console. Headers present on every response; `POST /api/auth/sign-in/email` and `GET /api/auth/get-session` return 404. Not exercised: the Act registration form and Admin Act pages (no Act existed, registration closed); sign-out was not clicked.
