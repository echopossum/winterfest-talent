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
	getAdminActView,
	listAllActs,
	removeAudioTrack,
	requiredAudioUploadSchema,
	restoreAct,
	withdrawAct
} from '#lib/server/show/index.ts';
import { withAudio } from './act-forms.ts';
import { actIdInput, uuid } from './schemas.ts';

/** Every Act in any state, narrowed by the search text. Admin only. */
export const getAllActs = query(v.string(), (text) =>
	runAsActor((actor, db) => listAllActs(actor, db, { query: text }))
);

/** One Act in any state with its phone formatted for display; null when there is no such Act. */
export const getAdminAct = query(uuid, (id) =>
	runAsActor((actor, db) => getAdminActView(actor, db, id))
);

const adminActFormSchema = v.intersect([
	actDetailsSchema,
	v.object({ actId: uuid, audio: audioUploadSchema })
]);

export const adminEdit = form(adminActFormSchema, async ({ actId, audio, ...details }) => {
	await runFormAsActor((actor, db) => editAct(actor, db, actId, details, withAudio(audio)));
	redirect(303, `/admin/acts/${actId}`);
});

export const adminWithdraw = form(actIdInput, async ({ actId }) => {
	await runFormAsActor((actor, db) => withdrawAct(actor, db, actId));
	redirect(303, `/admin/acts/${actId}`);
});

export const adminRestore = form(actIdInput, async ({ actId }) => {
	await runFormAsActor((actor, db) => restoreAct(actor, db, actId));
	redirect(303, `/admin/acts/${actId}`);
});

export const adminReplaceAudio = form(
	v.object({ actId: uuid, audio: requiredAudioUploadSchema }),
	async ({ actId, audio }) => {
		await runFormAsActor((actor, db) => attachAudioTrack(actor, db, audioStorage, actId, audio));
		redirect(303, `/admin/acts/${actId}`);
	}
);

export const adminRemoveAudio = form(actIdInput, async ({ actId }) => {
	await runFormAsActor((actor, db) => removeAudioTrack(actor, db, audioStorage, actId));
	redirect(303, `/admin/acts/${actId}`);
});
