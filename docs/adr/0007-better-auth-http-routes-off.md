# Better Auth's HTTP routes are not served

`hooks.server.ts` reads the session with `auth.api.getSession` but does not pass requests to Better Auth's `svelteKitHandler`, so `/api/auth/*` returns 404. The app's own sign-up, sign-in and sign-out forms call `auth.api` on the server, which keeps the sign-in lock in front of every way in and leaves nothing else (update profile, change password, direct sign-up) to defend. The `sveltekitCookies` plugin stays so server-side sign-in and sign-out set and clear the session cookie.

Trade-off: anyone who later adds Better Auth's browser client will find it has no endpoints to talk to. Add the forms as remote functions behind the same checks instead, or serve the handler again deliberately.
