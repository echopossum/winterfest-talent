import type { Handle } from '@sveltejs/kit/hooks';
import { auth } from '#lib/server/auth.ts';

// Better Auth's HTTP routes (/api/auth/*) are deliberately not served: the app's own forms call
// auth.api on the server, so the sign-in lock covers every path in. See ADR 0007.
export const handle: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return response;
};
