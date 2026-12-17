import { query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';

/** Every non-Withdrawn Act with a Media Link, by Stage Number. */
export const getMediaLinks = query(() => runAsActor(show.listMediaLinks));
