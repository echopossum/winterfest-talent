import { eq } from 'drizzle-orm';
import type { AudioStorage } from '../audio/audio-storage.ts';
import type { Db, Tx } from '../db/client.ts';
import { audioTracks } from '../db/schema.ts';
import { DomainError } from './errors.ts';

export type AudioTrack = typeof audioTracks.$inferSelect;

/** What the domain needs from an uploaded file; a web `File` fits. */
export type AudioUpload = {
	name: string;
	type: string;
	size: number;
	stream(): ReadableStream<Uint8Array>;
};

/** An Audio Track upload together with where to store it, for operations that save it with an Act. */
export type AudioAttachment = { storage: AudioStorage; file: AudioUpload };

export const maxAudioBytes = 100 * 1024 * 1024;

/** Accepted extensions, each with its canonical content type. */
const canonicalContentTypes: Record<string, string> = {
	mp3: 'audio/mpeg',
	m4a: 'audio/mp4',
	aac: 'audio/aac',
	wav: 'audio/wav',
	ogg: 'audio/ogg',
	flac: 'audio/flac'
};

export const formatsMessage =
	'Choose an audio file: mp3, m4a/aac, wav, ogg, or flac, up to 100 MB.';
const tooBigMessage = 'That file is over 100 MB. Choose a smaller one.';

/** Browsers and operating systems report odd or no types for audio files; the extension decides. */
function isAudioLikeType(contentType: string): boolean {
	return (
		contentType === '' ||
		contentType === 'application/octet-stream' ||
		contentType === 'application/ogg' ||
		contentType.startsWith('audio/')
	);
}

/** The file's lowercase extension and content type when it is an accepted audio file, else an error message. */
export function checkAudioFile(file: Pick<AudioUpload, 'name' | 'type' | 'size'>) {
	const extension = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
	const declared = file.type.split(';')[0].trim().toLowerCase();

	if (!(extension in canonicalContentTypes) || !isAudioLikeType(declared)) {
		return { error: formatsMessage };
	}
	if (file.size > maxAudioBytes) return { error: tooBigMessage };

	const contentType = declared.startsWith('audio/') ? declared : canonicalContentTypes[extension];
	return { extension, contentType };
}

/** Passes the stream through, failing it once more than the size limit has gone by. */
function limitedTo(stream: ReadableStream<Uint8Array>, counter: { bytes: number }) {
	return stream.pipeThrough(
		new TransformStream<Uint8Array, Uint8Array>({
			transform(chunk, controller) {
				counter.bytes += chunk.byteLength;
				if (counter.bytes > maxAudioBytes) {
					controller.error(new DomainError('validation_failure', tooBigMessage));
				} else {
					controller.enqueue(chunk);
				}
			}
		})
	);
}

export type StoredTrack = { track: AudioTrack; replacedKey: string | null };

/**
 * Writes the file to storage (counting the bytes actually received) and records it as the Act's
 * Audio Track, replacing any it has. The new file is written first, so the old track survives any
 * failure.
 */
async function storeAudioTrack(
	tx: Pick<Db, 'select' | 'insert'>,
	storage: AudioStorage,
	actId: string,
	file: AudioUpload,
	checked: { extension: string; contentType: string },
	onStored: (storageKey: string) => void
): Promise<StoredTrack> {
	const counter = { bytes: 0 };
	const storageKey = await storage.put(actId, checked.extension, limitedTo(file.stream(), counter));
	onStored(storageKey);

	// Locked so two replacements at once can't both see the same old file and orphan one new one.
	// (When the Act has no track yet, the caller's lock on the Act row serializes them.)
	const [previous] = await tx
		.select()
		.from(audioTracks)
		.where(eq(audioTracks.actId, actId))
		.for('update');
	const values = {
		storageKey,
		originalFilename: file.name,
		contentType: checked.contentType,
		size: counter.bytes,
		uploadedAt: new Date()
	};
	const [track] = await tx
		.insert(audioTracks)
		.values({ actId, ...values })
		.onConflictDoUpdate({ target: audioTracks.actId, set: values })
		.returning();

	return { track, replacedKey: previous?.storageKey ?? null };
}

/**
 * Validates the file, then runs `write` in a transaction in which `store(actId)` saves the file as
 * that Act's Audio Track. If anything fails the transaction rolls back and the stored file is
 * deleted; after commit the replaced file (if any) is deleted, best effort.
 */
export async function withAudioTrack<T>(
	db: Db,
	attachment: AudioAttachment,
	write: (tx: Tx, store: (actId: string) => Promise<StoredTrack>) => Promise<T>
): Promise<T> {
	const { storage, file } = attachment;
	const checked = checkAudioFile(file);
	if ('error' in checked) throw new DomainError('validation_failure', checked.error);

	let writtenKey: string | undefined;
	let replacedKey: string | null = null;
	let result: T;
	try {
		result = await db.transaction((tx) =>
			write(tx, async (actId) => {
				const stored = await storeAudioTrack(tx, storage, actId, file, checked, (key) => {
					writtenKey = key;
				});
				replacedKey = stored.replacedKey;
				return stored;
			})
		);
	} catch (e) {
		if (writtenKey) await storage.delete(writtenKey);
		throw e;
	}

	// The new track is committed, so failing to tidy up the old file must not report the save as failed.
	if (replacedKey) {
		await storage.delete(replacedKey).catch((e: unknown) => {
			console.error(`Could not delete replaced Audio Track ${replacedKey}`, e);
		});
	}
	return result;
}
