import { eq } from 'drizzle-orm';
import * as v from 'valibot';
import type { AudioStorage } from '../audio/audio-storage.ts';
import type { Db } from '../db/client.ts';
import { acts, audioTracks } from '../db/schema.ts';
import { requireUser, type Actor } from './actor.ts';
import { loadChangeableAct, requireMyActId } from './acts.ts';
import { canEnter } from './areas.ts';
import {
	checkAudioFile,
	withAudioTrack,
	type AudioTrack,
	type AudioUpload
} from './audio-upload.ts';
import { DomainError } from './errors.ts';

export {
	maxAudioBytes,
	type AudioAttachment,
	type AudioTrack,
	type AudioUpload
} from './audio-upload.ts';

const validAudioFile = v.check(
	(file: File) => !('error' in checkAudioFile(file)),
	(issue) => (checkAudioFile(issue.input) as { error: string }).error
);

/** A required Audio Track upload, as a form submits it. */
export const requiredAudioUploadSchema = v.pipe(
	v.file('Choose an audio file.'),
	v.check((file) => file.size > 0 || file.name !== '', 'Choose an audio file.'),
	validAudioFile
);

/**
 * An optional Audio Track upload as the forms submit it. An empty file input arrives as an empty,
 * unnamed file, which counts as no file at all.
 */
export const audioUploadSchema = v.optional(
	v.union([
		v.pipe(
			v.file(),
			v.check((file) => file.size === 0 && file.name === ''),
			v.transform(() => undefined)
		),
		requiredAudioUploadSchema
	])
);

/** Attaches an Audio Track to an Act, replacing any it has. Same lock rules as editing the Act. */
export async function attachAudioTrack(
	actor: Actor,
	db: Db,
	storage: AudioStorage,
	actId: string,
	file: AudioUpload
): Promise<AudioTrack> {
	const checked = checkAudioFile(file);
	if ('error' in checked) throw new DomainError('validation_failure', checked.error);

	return withAudioTrack(db, { storage, file }, async (tx, store) => {
		await loadChangeableAct(actor, tx, actId);
		return (await store(actId)).track;
	});
}

/** Attaches an Audio Track to the actor's own current Act (see `attachAudioTrack`). */
export async function attachMyAudioTrack(
	actor: Actor,
	db: Db,
	storage: AudioStorage,
	file: AudioUpload
): Promise<AudioTrack> {
	return attachAudioTrack(actor, db, storage, await requireMyActId(actor, db), file);
}

/** Removes the Audio Track from the actor's own current Act (see `removeAudioTrack`). */
export async function removeMyAudioTrack(
	actor: Actor,
	db: Db,
	storage: AudioStorage
): Promise<void> {
	return removeAudioTrack(actor, db, storage, await requireMyActId(actor, db));
}

/** Removes an Act's Audio Track, if it has one. Same lock rules as editing the Act. */
export async function removeAudioTrack(
	actor: Actor,
	db: Db,
	storage: AudioStorage,
	actId: string
): Promise<void> {
	const removed = await db.transaction(async (tx) => {
		await loadChangeableAct(actor, tx, actId);
		const [row] = await tx.delete(audioTracks).where(eq(audioTracks.actId, actId)).returning();
		return row;
	});
	if (removed) await storage.delete(removed.storageKey);
}

/** An Act's Audio Track, or null when it has none. Visible to the Act's owner and to Admins. */
export async function getAudioTrack(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AudioTrack | null> {
	const user = requireUser(actor);

	const [row] = await db
		.select({ track: audioTracks, ownerId: acts.ownerId })
		.from(acts)
		.leftJoin(audioTracks, eq(audioTracks.actId, acts.id))
		.where(eq(acts.id, actId));

	if (!row || (!canEnter(user, 'admin') && row.ownerId !== user.userId)) return null;
	return row.track;
}
