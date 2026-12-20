import type { Handle } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
import { auth } from '#lib/server/auth.ts';

const session: Handle = async ({ event, resolve }) => {
	const found = await auth.api.getSession({ headers: event.request.headers });

	if (found) {
		event.locals.session = found.session;
		event.locals.user = found.user;
	}

	return resolve(event);
};

const securityHeaders: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return response;
};

// Better Auth's HTTP routes (/api/auth/*) are deliberately not served: the app's own forms call
// auth.api on the server, so the sign-in lock covers every path in. See ADR 0007.
export const handle = sequence(session, securityHeaders);
