import { redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import {
	actDetailsSchema,
	editAct,
	getAdminActView,
	listAllActs,
	moveAct
} from '#lib/server/show/index.ts';
import { actIdInput, uuid } from './schemas.ts';

/** Every Act in any state, narrowed by the search text. Admin only. */
export const getAllActs = query(v.string(), (text) =>
	runAsActor((actor, db) => listAllActs(actor, db, { query: text }))
);

/** One Act in any state with its phone formatted for display; null when there is no such Act. */
export const getAdminAct = query(uuid, (id) =>
	runAsActor((actor, db) => getAdminActView(actor, db, id))
);

const adminActFormSchema = v.intersect([actDetailsSchema, v.object({ actId: uuid })]);

export const adminEdit = form(adminActFormSchema, async ({ actId, ...details }) => {
	await runFormAsActor((actor, db) => editAct(actor, db, actId, details));
	redirect(303, `/admin/acts/${actId}`);
});

export const adminWithdraw = form(actIdInput, async ({ actId }) => {
	await runFormAsActor((actor, db) => moveAct(actor, db, actId, 'withdraw'));
	redirect(303, `/admin/acts/${actId}`);
});

export const adminRestore = form(actIdInput, async ({ actId }) => {
	await runFormAsActor((actor, db) => moveAct(actor, db, actId, 'restore'));
	redirect(303, `/admin/acts/${actId}`);
});
