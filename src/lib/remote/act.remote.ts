import { redirect } from '@sveltejs/kit';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import {
	actDetailsSchema,
	editMyAct,
	getMyActView,
	moveAct,
	registerAct,
	requireMyActId
} from '#lib/server/show/index.ts';

/**
 * The signed-in account's current Act, with its phone formatted for display; null when it has none.
 * `lock` says why the Lead Performer can't edit or withdraw it right now (null when they can).
 */
export const getMyAct = query(() => runAsActor(getMyActView));

export const register = form(actDetailsSchema, async (details) => {
	await runFormAsActor((actor, db) => registerAct(actor, db, details));
	redirect(303, '/');
});

/** Edits the signed-in account's own current Act. */
export const edit = form(actDetailsSchema, async (details) => {
	await runFormAsActor((actor, db) => editMyAct(actor, db, details));
	redirect(303, '/');
});

/** Withdraws the signed-in account's own current Act. */
export const withdraw = form(async () => {
	await runFormAsActor(async (actor, db) =>
		moveAct(actor, db, await requireMyActId(actor, db), 'withdraw')
	);
	redirect(303, '/');
});
