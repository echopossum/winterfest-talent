import { redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import { audioStorage } from '#lib/server/audio/index.ts';
import {
	DomainError,
	actDetailsSchema,
	attachAudioTrack,
	audioUploadSchema,
	editAct,
	formatPhone,
	getAudioTrack,
	getMyAct as findMyAct,
	isRegistrationOpen,
	ownerChangeBlock,
	registerAct,
	removeAudioTrack,
	requiredAudioUploadSchema,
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
		const track = await getAudioTrack(actor, db, act.id);
		return {
			...act,
			audioFilename: track?.originalFilename ?? null,
			phone: formatPhone(act.phone),
			lock: ownerChangeBlock(act.status, await isRegistrationOpen(db))
		};
	})
);

/** Act details plus the optional Audio Track file, as the registration and edit forms submit them. */
const actFormSchema = v.intersect([actDetailsSchema, v.object({ audio: audioUploadSchema })]);

export const register = form(actFormSchema, async ({ audio, ...details }) => {
	await runFormAsActor(async (actor, db) => {
		const act = await registerAct(actor, db, details);
		if (audio) await attachAudioTrack(actor, db, audioStorage, act.id, audio);
	});
	redirect(303, '/');
});

/** Edits the signed-in account's own current Act. */
export const edit = form(actFormSchema, async ({ audio, ...details }) => {
	await runFormAsActor(async (actor, db) => {
		const act = await findMyAct(actor, db);
		if (!act) throw new DomainError('not_permitted');
		await editAct(actor, db, act.id, details);
		if (audio) await attachAudioTrack(actor, db, audioStorage, act.id, audio);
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

/** Attaches an Audio Track to the signed-in account's own current Act, replacing any it has. */
export const replaceAudio = form(
	v.object({ audio: requiredAudioUploadSchema }),
	async ({ audio }) => {
		await runFormAsActor(async (actor, db) => {
			const act = await findMyAct(actor, db);
			if (!act) throw new DomainError('not_permitted');
			await attachAudioTrack(actor, db, audioStorage, act.id, audio);
		});
		redirect(303, '/');
	}
);

/** Removes the Audio Track from the signed-in account's own current Act. */
export const removeAudio = form(async () => {
	await runFormAsActor(async (actor, db) => {
		const act = await findMyAct(actor, db);
		if (!act) throw new DomainError('not_permitted');
		await removeAudioTrack(actor, db, audioStorage, act.id);
	});
	redirect(303, '/');
});
