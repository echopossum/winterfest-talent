import { redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import { audioStorage } from '#lib/server/audio/index.ts';
import {
	attachMyAudioTrack,
	editMyAct,
	getMyActView,
	moveAct,
	registerAct,
	removeMyAudioTrack,
	requiredAudioUploadSchema,
	requireMyActId
} from '#lib/server/show/index.ts';
import { actFormSchema, withAudio } from './act-forms.ts';

/**
 * The signed-in account's current Act, with its phone formatted for display; null when it has none.
 * `lock` says why the Lead Performer can't edit or withdraw it right now (null when they can).
 */
export const getMyAct = query(() => runAsActor(getMyActView));

export const register = form(actFormSchema, async ({ audio, ...details }) => {
	await runFormAsActor((actor, db) => registerAct(actor, db, details, withAudio(audio)));
	redirect(303, '/');
});

/** Edits the signed-in account's own current Act. */
export const edit = form(actFormSchema, async ({ audio, ...details }) => {
	await runFormAsActor((actor, db) => editMyAct(actor, db, details, withAudio(audio)));
	redirect(303, '/');
});

/** Withdraws the signed-in account's own current Act. */
export const withdraw = form(async () => {
	await runFormAsActor(async (actor, db) =>
		moveAct(actor, db, await requireMyActId(actor, db), 'withdraw')
	);
	redirect(303, '/');
});

/** Attaches an Audio Track to the signed-in account's own current Act, replacing any it has. */
export const replaceAudio = form(
	v.object({ audio: requiredAudioUploadSchema }),
	async ({ audio }) => {
		await runFormAsActor((actor, db) => attachMyAudioTrack(actor, db, audioStorage, audio));
		redirect(303, '/');
	}
);

/** Removes the Audio Track from the signed-in account's own current Act. */
export const removeAudio = form(async () => {
	await runFormAsActor((actor, db) => removeMyAudioTrack(actor, db, audioStorage));
	redirect(303, '/');
});
