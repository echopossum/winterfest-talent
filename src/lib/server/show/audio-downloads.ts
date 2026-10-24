import { and, asc, eq, gt } from 'drizzle-orm';
import { Zip, ZipPassThrough } from 'fflate';
import type { AudioStorage } from '../audio/audio-storage.ts';
import type { Db } from '../db/client.ts';
import { acts, audioTracks } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { notWithdrawn } from './act-lifecycle.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';

export type AudioListEntry = {
	actId: string;
	stageNumber: number;
	firstName: string;
	lastName: string;
	originalFilename: string;
	size: number;
	uploadedAt: Date;
	/** `NNN - First L.ext`, so a folder of downloads sorts by Stage Number. */
	downloadName: string;
};

export type AudioDownload = {
	filename: string;
	contentType: string;
	stream: ReadableStream<Uint8Array>;
};

type Row = {
	actId: string;
	stageNumber: number;
	firstName: string;
	lastName: string;
	originalFilename: string;
	storageKey: string;
	contentType: string;
	size: number;
	uploadedAt: Date;
};

const safe = (text: string) => text.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim();

function downloadNameFor(row: Row): string {
	const extension = row.storageKey.split('.').pop();
	const initial = Array.from(safe(row.lastName))[0] ?? '';
	const who = [safe(row.firstName), initial && `${initial.toUpperCase()}`]
		.filter(Boolean)
		.join(' ');
	return `${String(row.stageNumber).padStart(3, '0')} - ${who}.${extension}`;
}

/** Non-Withdrawn Acts' Audio Tracks by Stage Number, optionally only those uploaded after `since`. */
async function selectTracks(db: Db, options: { since?: Date; actId?: string } = {}) {
	const rows: Row[] = await db
		.select({
			actId: acts.id,
			stageNumber: acts.stageNumber,
			firstName: acts.firstName,
			lastName: acts.lastName,
			originalFilename: audioTracks.originalFilename,
			storageKey: audioTracks.storageKey,
			contentType: audioTracks.contentType,
			size: audioTracks.size,
			uploadedAt: audioTracks.uploadedAt
		})
		.from(audioTracks)
		.innerJoin(acts, eq(acts.id, audioTracks.actId))
		.where(
			and(
				notWithdrawn,
				options.since ? gt(audioTracks.uploadedAt, options.since) : undefined,
				options.actId ? eq(acts.id, options.actId) : undefined
			)
		)
		.orderBy(asc(acts.stageNumber));
	return rows;
}

/** Every non-Withdrawn Act with an Audio Track. For Staff and Admins. */
export async function listAudioTracks(actor: Actor, db: Db): Promise<AudioListEntry[]> {
	assertCanEnter(actor, 'staff');
	const rows = await selectTracks(db);
	return rows.map((row) => ({
		actId: row.actId,
		stageNumber: row.stageNumber,
		firstName: row.firstName,
		lastName: row.lastName,
		originalFilename: row.originalFilename,
		size: row.size,
		uploadedAt: row.uploadedAt,
		downloadName: downloadNameFor(row)
	}));
}

/** One Act's Audio Track as a named stream. For Staff and Admins. */
export async function downloadAudioTrack(
	actor: Actor,
	db: Db,
	storage: AudioStorage,
	actId: string
): Promise<AudioDownload> {
	assertCanEnter(actor, 'staff');
	const [row] = await selectTracks(db, { actId });
	if (!row) throw new DomainError('invalid_act_state', 'That Act has no Audio Track to download.');
	return {
		filename: downloadNameFor(row),
		contentType: row.contentType,
		stream: await storage.get(row.storageKey)
	};
}

/** A zip, built as it streams, of the given tracks (stored, not compressed: audio is already). */
function zipOf(storage: AudioStorage, rows: Row[]): ReadableStream<Uint8Array> {
	const queue: Uint8Array[] = [];
	let failure: unknown;
	let finished = false;
	let cancelled = false;
	let wake: (() => void) | undefined;
	const notify = () => {
		wake?.();
		wake = undefined;
	};

	const zip = new Zip((error, chunk, final) => {
		if (error) failure = error;
		else queue.push(chunk);
		if (final) finished = true;
		notify();
	});

	// Feed entries one at a time, so only a little audio is in memory at once.
	(async () => {
		try {
			for (const row of rows) {
				if (cancelled) return;
				const entry = new ZipPassThrough(downloadNameFor(row));
				zip.add(entry);
				const reader = (await storage.get(row.storageKey)).getReader();
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					entry.push(value);
					// Back off while the consumer is behind.
					while (queue.length > 8 && !cancelled) await new Promise<void>((r) => (wake = r));
					// The download was abandoned: release the open file and stop.
					if (cancelled) {
						await reader.cancel();
						return;
					}
				}
				entry.push(new Uint8Array(0), true);
			}
			zip.end();
		} catch (e) {
			failure = e;
			notify();
		}
	})();

	return new ReadableStream<Uint8Array>({
		async pull(controller) {
			while (queue.length === 0 && !finished && failure === undefined)
				await new Promise<void>((r) => (wake = r));
			if (failure !== undefined) return controller.error(failure);
			const chunk = queue.shift();
			if (chunk) controller.enqueue(chunk);
			notify();
			if (queue.length === 0 && finished) controller.close();
		},
		cancel() {
			cancelled = true;
			queue.length = 0;
			zip.terminate();
			notify();
		}
	});
}

/** Every non-Withdrawn Act's Audio Track in one zip. For Staff and Admins. */
export async function downloadAllAudio(
	actor: Actor,
	db: Db,
	storage: AudioStorage
): Promise<ReadableStream<Uint8Array>> {
	assertCanEnter(actor, 'staff');
	return zipOf(storage, await selectTracks(db));
}

/** A zip of the tracks uploaded or replaced after `since`. For Staff and Admins. */
export async function downloadAudioChangedSince(
	actor: Actor,
	db: Db,
	storage: AudioStorage,
	since: Date
): Promise<ReadableStream<Uint8Array>> {
	assertCanEnter(actor, 'staff');
	return zipOf(storage, await selectTracks(db, { since }));
}
