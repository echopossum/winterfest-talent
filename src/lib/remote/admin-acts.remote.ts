import { redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import { audioStorage } from '#lib/server/audio/index.ts';
import {
	actDetailsSchema,
	attachAudioTrack,
	audioUploadSchema,
	editAct,
	formatPhone,
	getActForAdmin,
	listAllActs,
	removeAudioTrack,
	requiredAudioUploadSchema,
	restoreAct,
	withdrawAct
} from '#lib/server/show/index.ts';

const actId = v.pipe(v.string(), v.uuid());

/** Every Act in any state, narrowed by the search text. Admin only. */
export const getAllActs = query(v.string(), (text) =>
	runAsActor((actor, db) => listAllActs(actor, db, { query: text }))
);

/** One Act in any state with its phone formatted for display; null when there is no such Act. */
export const getAdminAct = query(actId, (id) =>
	runAsActor(async (actor, db) => {
		const act = await getActForAdmin(actor, db, id);
		return act && { ...act, phone: formatPhone(act.phone) };
	})
);

const adminActFormSchema = v.intersect([
	actDetailsSchema,
	v.object({ actId, audio: audioUploadSchema })
]);

export const adminEdit = form(adminActFormSchema, async ({ actId, audio, ...details }) => {
	await runFormAsActor(async (actor, db) => {
		await editAct(actor, db, actId, details);
		if (audio) await attachAudioTrack(actor, db, audioStorage, actId, audio);
	});
	redirect(303, `/admin/acts/${actId}`);
});

export const adminWithdraw = form(v.object({ actId }), async ({ actId }) => {
	await runFormAsActor((actor, db) => withdrawAct(actor, db, actId));
	redirect(303, `/admin/acts/${actId}`);
});

export const adminRestore = form(v.object({ actId }), async ({ actId }) => {
	await runFormAsActor((actor, db) => restoreAct(actor, db, actId));
	redirect(303, `/admin/acts/${actId}`);
});

export const adminReplaceAudio = form(
	v.object({ actId, audio: requiredAudioUploadSchema }),
	async ({ actId, audio }) => {
		await runFormAsActor((actor, db) => attachAudioTrack(actor, db, audioStorage, actId, audio));
		redirect(303, `/admin/acts/${actId}`);
	}
);

export const adminRemoveAudio = form(v.object({ actId }), async ({ actId }) => {
	await runFormAsActor((actor, db) => removeAudioTrack(actor, db, audioStorage, actId));
	redirect(303, `/admin/acts/${actId}`);
});
