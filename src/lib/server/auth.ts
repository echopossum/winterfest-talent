import { BETTER_AUTH_SECRET, INITIAL_ADMIN_EMAIL } from '$app/env/private';
import { building } from '$app/env';
import { getRequestEvent } from '$app/server';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { createAuth } from './create-auth.ts';
import { db } from './db/index.ts';
import { siteUrl } from './site-url.ts';

export const auth = createAuth({
	db,
	// The build analyses server modules without runtime secrets; Better Auth refuses an empty secret.
	secret: building ? 'build-time-placeholder-never-used-at-runtime' : BETTER_AUTH_SECRET,
	baseURL: siteUrl,
	initialAdminEmail: INITIAL_ADMIN_EMAIL,
	// Lets server-side auth calls in remote functions set cookies. Must be the last plugin.
	plugins: [sveltekitCookies(getRequestEvent)]
});
