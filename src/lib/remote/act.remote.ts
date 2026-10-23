import { redirect } from '@sveltejs/kit';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import {
	actDetailsSchema,
	formatPhone,
	getMyAct as findMyAct,
	registerAct
} from '#lib/server/show/index.ts';

/** The signed-in account's current Act, with its phone formatted for display; null when it has none. */
export const getMyAct = query(() =>
	runAsActor(async (actor, db) => {
		const act = await findMyAct(actor, db);
		return act && { ...act, phone: formatPhone(act.phone) };
	})
);

export const register = form(actDetailsSchema, async (details) => {
	await runFormAsActor((actor, db) => registerAct(actor, db, details));
	redirect(303, '/');
});
