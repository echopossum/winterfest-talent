import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';
import { actIdInput } from './schemas.ts';

/** The On Stage Act, the next few Acts, and the recently performed Acts. */
export const getBackstage = query(() => runAsActor(show.getBackstage));

export const markActPerformed = command(actIdInput, async (input) => {
	await runAsActor((actor, db) => show.markPerformed(actor, db, input));
});

export const sendActToBack = command(actIdInput, async (input) => {
	await runAsActor((actor, db) => show.sendToBack(actor, db, input));
});

export const undoActPerformed = command(actIdInput, async (input) => {
	await runAsActor((actor, db) => show.undoPerformed(actor, db, input));
});
