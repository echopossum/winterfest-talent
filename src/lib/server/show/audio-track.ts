import { eq } from 'drizzle-orm';
import * as v from 'valibot';
import type { AudioStorage } from '../audio/audio-storage.ts';
import type { Db } from '../db/client.ts';
import { acts, audioTracks } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { loadChangeableAct } from './acts.ts';
import { DomainError } from './errors.ts';

export type AudioTrack = typeof audioTracks.$inferSelect;

/** What the domain needs from an uploaded file; a web `File` fits. */
export type AudioUpload = {
	name: string;
	type: string;
	size: number;
	stream(): ReadableStream<Uint8Array>;
};

export const maxAudioBytes = 100 * 1024 * 1024;

const acceptedContentTypes: Record<string, string[]> = {
	mp3: ['audio/mpeg', 'audio/mp3'],
	m4a: ['audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac'],
	aac: ['audio/aac', 'audio/aacp', 'audio/x-aac', 'audio/mp4'],
	wav: ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave'],
	ogg: ['audio/ogg', 'application/ogg'],
	flac: ['audio/flac', 'audio/x-flac']
};

const formatsMessage = 'Choose an audio file: mp3, m4a/aac, wav, ogg, or flac, up to 100 MB.';

/** The file's lowercase extension and content type when it is an accepted audio file, else an error message. */
function checkAudioFile(file: Pick<AudioUpload, 'name' | 'type' | 'size'>) {
	const extension = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
	const contentType = file.type.split(';')[0].trim().toLowerCase();

	if (!acceptedContentTypes[extension]?.includes(contentType)) return { error: formatsMessage };
	if (file.size > maxAudioBytes)
		return { error: 'That file is over 100 MB. Choose a smaller one.' };
	return { extension, contentType };
}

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
	await loadChangeableAct(actor, db, actId);

	// Write the new file first, so the old track survives any failure.
	const storageKey = await storage.put(actId, checked.extension, file.stream());

	let previous: AudioTrack | undefined;
	let track: AudioTrack;
	try {
		[previous] = await db.select().from(audioTracks).where(eq(audioTracks.actId, actId));
		const values = {
			storageKey,
			originalFilename: file.name,
			contentType: checked.contentType,
			size: file.size,
			uploadedAt: new Date()
		};
		[track] = await db
			.insert(audioTracks)
			.values({ actId, ...values })
			.onConflictDoUpdate({ target: audioTracks.actId, set: values })
			.returning();
	} catch (e) {
		await storage.delete(storageKey);
		throw e;
	}

	if (previous) await storage.delete(previous.storageKey);
	return track;
}

/** Removes an Act's Audio Track, if it has one. Same lock rules as editing the Act. */
export async function removeAudioTrack(
	actor: Actor,
	db: Db,
	storage: AudioStorage,
	actId: string
): Promise<void> {
	await loadChangeableAct(actor, db, actId);

	const [removed] = await db.delete(audioTracks).where(eq(audioTracks.actId, actId)).returning();
	if (removed) await storage.delete(removed.storageKey);
}

/** An Act's Audio Track, or null when it has none. Visible to the Act's owner and to Admins. */
export async function getAudioTrack(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AudioTrack | null> {
	if (actor.kind === 'anonymous') throw new DomainError('not_permitted');

	const [row] = await db
		.select({ track: audioTracks, ownerId: acts.ownerId })
		.from(acts)
		.leftJoin(audioTracks, eq(audioTracks.actId, acts.id))
		.where(eq(acts.id, actId));

	if (!row || (actor.role !== 'admin' && row.ownerId !== actor.userId)) return null;
	return row.track;
}
