import { query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';

/** Public: the redacted Running Order for the projector. Needs no sign-in. */
export const getProjectorView = query(() => runAsActor(show.projectorView));
