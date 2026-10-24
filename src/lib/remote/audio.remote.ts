import { query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';

/** Every non-Withdrawn Act with an Audio Track, by Stage Number. */
export const getAudioList = query(() => runAsActor(show.listAudioTracks));
