import { query } from '$app/server';
import { BETTER_AUTH_URL, VERCEL_ENV, VERCEL_URL } from '$app/env/private';
import { runAsActor } from '#lib/server/adapter.ts';
import { publicUrl } from '#lib/server/public-url.ts';
import * as show from '#lib/server/show/index.ts';

/** Public: the redacted Running Order for the projector, with the registration invitation. Needs no sign-in. */
export const getProjectorView = query(() =>
	runAsActor((actor, db) =>
		show.projectorView(actor, db, publicUrl({ VERCEL_ENV, VERCEL_URL, BETTER_AUTH_URL }))
	)
);
