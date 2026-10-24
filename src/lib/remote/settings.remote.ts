import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import { isRegistrationOpen, setRegistrationOpen as setOpen } from '#lib/server/show/index.ts';

/** Whether new Acts can register. */
export const getRegistrationOpen = query(() => runAsActor((_actor, db) => isRegistrationOpen(db)));

/** Admin only: turn Registration Open on or off. */
export const setRegistrationOpen = command(v.boolean(), async (open) => {
	await runAsActor((actor, db) => setOpen(actor, db, open));
	await getRegistrationOpen().refresh();
});
