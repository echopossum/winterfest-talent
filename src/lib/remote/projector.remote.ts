import { query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import { siteUrl } from '#lib/server/site-url.ts';
import * as show from '#lib/server/show/index.ts';

/** Public: the redacted Running Order for the projector, with the registration invitation. Needs no sign-in. */
export const getProjectorView = query(() =>
	runAsActor((actor, db) => show.projectorView(actor, db, siteUrl))
);
