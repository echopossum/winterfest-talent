import { redirect } from '@sveltejs/kit';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import {
	DomainError,
	actDetailsSchema,
	editAct,
	formatPhone,
	getMyAct as findMyAct,
	isRegistrationOpen,
	ownerChangeBlock,
	registerAct,
	withdrawAct
} from '#lib/server/show/index.ts';

/**
 * The signed-in account's current Act, with its phone formatted for display; null when it has none.
 * `lock` says why the Lead Performer can't edit or withdraw it right now (null when they can).
 */
export const getMyAct = query(() =>
	runAsActor(async (actor, db) => {
		const act = await findMyAct(actor, db);
		if (!act) return null;
		return {
			...act,
			phone: formatPhone(act.phone),
			lock: ownerChangeBlock(act.status, await isRegistrationOpen(db))
		};
	})
);

export const register = form(actDetailsSchema, async (details) => {
	await runFormAsActor((actor, db) => registerAct(actor, db, details));
	redirect(303, '/');
});

/** Edits the signed-in account's own current Act. */
export const edit = form(actDetailsSchema, async (details) => {
	await runFormAsActor(async (actor, db) => {
		const act = await findMyAct(actor, db);
		if (!act) throw new DomainError('not_permitted');
		await editAct(actor, db, act.id, details);
	});
	redirect(303, '/');
});

/** Withdraws the signed-in account's own current Act. */
export const withdraw = form(async () => {
	await runFormAsActor(async (actor, db) => {
		const act = await findMyAct(actor, db);
		if (!act) throw new DomainError('not_permitted');
		await withdrawAct(actor, db, act.id);
	});
	redirect(303, '/');
});
