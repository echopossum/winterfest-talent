import { eq } from 'drizzle-orm';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAudioStorage, type AudioStorage } from '#lib/server/audio/audio-storage.ts';
import { acts, audioTracks } from '#lib/server/db/schema.ts';
import {
	attachAudioTrack,
	downloadAllAudio,
	downloadAudioChangedSince,
	downloadAudioTrack,
	listAudioTracks,
	setRegistrationOpen
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anActInState,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

let root: string;
let storage: AudioStorage;

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), 'audio-'));
	storage = createAudioStorage(root);
	await setRegistrationOpen(await anAdmin(), db, true);
});

afterEach(() => rm(root, { recursive: true, force: true }));

/** An Act with an Audio Track, with the Act's Stage Number and Lead Performer set as given. */
async function anActWithTrack(
	options: {
		stageNumber?: number;
		firstName?: string;
		lastName?: string;
		status?: 'registered' | 'withdrawn';
		filename?: string;
		contents?: string;
		uploadedAt?: Date;
	} = {}
) {
	const { act, owner } = await anActInState(options.status ?? 'registered');
	const [updated] = await db
		.update(acts)
		.set({
			...(options.stageNumber !== undefined && { stageNumber: options.stageNumber }),
			firstName: options.firstName ?? 'Sam',
			...(options.lastName !== undefined && { lastName: options.lastName })
		})
		.where(eq(acts.id, act.id))
		.returning();
	const file = new File([options.contents ?? 'audio'], options.filename ?? 'song.mp3', {
		type: options.filename?.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg'
	});
	// Attaching is locked for withdrawn Acts, so attach while registered.
	if (options.status === 'withdrawn') {
		await db.update(acts).set({ status: 'registered' }).where(eq(acts.id, act.id));
		await attachAudioTrack(owner, db, storage, act.id, file);
		await db.update(acts).set({ status: 'withdrawn' }).where(eq(acts.id, act.id));
	} else {
		await attachAudioTrack(owner, db, storage, act.id, file);
	}
	if (options.uploadedAt)
		await db
			.update(audioTracks)
			.set({ uploadedAt: options.uploadedAt })
			.where(eq(audioTracks.actId, act.id));
	return { act: updated, owner };
}

async function zipEntries(stream: ReadableStream<Uint8Array>) {
	const files = unzipSync(new Uint8Array(await new Response(stream).arrayBuffer()));
	return Object.fromEntries(
		Object.entries(files).map(([name, data]) => [name, Buffer.from(data).toString()])
	);
}

const outsiders = async () => [anAnonymousVisitor(), await aUserWithNoRole(), await aJudge()];

describe('the Audio list', () => {
	it('lists non-Withdrawn Acts that have an Audio Track, by Stage Number', async () => {
		await anActWithTrack({ stageNumber: 9001, firstName: 'Zed', lastName: 'Zane' });
		await anActWithTrack({
			stageNumber: 9000,
			firstName: 'Jamie',
			lastName: 'Rowe',
			filename: 'My Song.mp3'
		});
		await anActWithTrack({ stageNumber: 9002, status: 'withdrawn' });
		await anActInState('registered'); // no track

		const list = await listAudioTracks(await aStaffMember(), db);
		const mine = list.filter((e) => e.stageNumber >= 9000);

		expect(mine.map((e) => e.stageNumber)).toEqual([9000, 9001]);
		expect(mine[0]).toMatchObject({
			firstName: 'Jamie',
			lastName: 'Rowe',
			originalFilename: 'My Song.mp3',
			size: 5
		});
		expect(mine[0].uploadedAt).toBeInstanceOf(Date);
	});

	it('is for Staff and Admins only', async () => {
		await listAudioTracks(await anAdmin(), db);
		for (const actor of await outsiders())
			await expect(listAudioTracks(actor, db)).rejects.toMatchObject({ code: 'not_permitted' });
	});
});

describe('downloading one Audio Track', () => {
	it('streams the file named by zero-padded Stage Number and Lead Performer', async () => {
		const { act } = await anActWithTrack({
			stageNumber: 73,
			firstName: 'Jamie',
			lastName: 'Rowe',
			contents: 'the song'
		});

		const download = await downloadAudioTrack(await aStaffMember(), db, storage, act.id);

		expect(download.filename).toBe('073 - Jamie R.mp3');
		expect(download.contentType).toBe('audio/mpeg');
		expect(await new Response(download.stream).text()).toBe('the song');
	});

	it('is not available for a Withdrawn Act or an Act with no track', async () => {
		const withdrawn = await anActWithTrack({ status: 'withdrawn' });
		const bare = await anActInState('registered');
		const staff = await aStaffMember();

		await expect(downloadAudioTrack(staff, db, storage, withdrawn.act.id)).rejects.toMatchObject({
			code: 'invalid_act_state'
		});
		await expect(downloadAudioTrack(staff, db, storage, bare.act.id)).rejects.toMatchObject({
			code: 'invalid_act_state'
		});
	});

	it('is for Staff and Admins only', async () => {
		const { act } = await anActWithTrack();
		for (const actor of await outsiders())
			await expect(downloadAudioTrack(actor, db, storage, act.id)).rejects.toMatchObject({
				code: 'not_permitted'
			});
		await downloadAudioTrack(await anAdmin(), db, storage, act.id);
	});
});

describe('downloading a zip', () => {
	it('contains every non-Withdrawn Act track as "NNN - First L.ext"', async () => {
		await anActWithTrack({ stageNumber: 5, firstName: 'Jamie', lastName: 'Rowe', contents: 'a' });
		await anActWithTrack({
			stageNumber: 123,
			firstName: 'Kim',
			lastName: 'Lee',
			filename: 'k.wav',
			contents: 'b'
		});
		await anActWithTrack({ stageNumber: 7, status: 'withdrawn' });

		const entries = await zipEntries(await downloadAllAudio(await aStaffMember(), db, storage));

		expect(entries['005 - Jamie R.mp3']).toBe('a');
		expect(entries['123 - Kim L.wav']).toBe('b');
		expect(Object.keys(entries).some((n) => n.startsWith('007'))).toBe(false);
	});

	it('"changed since" holds only tracks uploaded after the chosen time', async () => {
		const since = new Date('2030-01-01T12:00:00Z');
		await anActWithTrack({ stageNumber: 11, uploadedAt: new Date('2030-01-01T11:59:00Z') });
		await anActWithTrack({
			stageNumber: 12,
			contents: 'new',
			uploadedAt: new Date('2030-01-01T12:01:00Z')
		});
		await anActWithTrack({
			stageNumber: 13,
			status: 'withdrawn',
			uploadedAt: new Date('2030-01-02')
		});

		const entries = await zipEntries(
			await downloadAudioChangedSince(await anAdmin(), db, storage, since)
		);

		expect(Object.keys(entries).map((n) => n.slice(0, 3))).toEqual(['012']);
	});

	it('stops reading the track when the download is abandoned', async () => {
		await anActWithTrack();
		let fileReleased!: () => void;
		const released = new Promise<void>((resolve) => (fileReleased = resolve));
		// A track far longer than the zip buffers, so reading has to wait on the download.
		const endless: AudioStorage = {
			...storage,
			get: async () =>
				new ReadableStream<Uint8Array>({
					pull: (controller) => controller.enqueue(new Uint8Array(1024)),
					cancel: () => fileReleased()
				})
		};

		const download = (await downloadAllAudio(await aStaffMember(), db, endless)).getReader();
		await download.read();
		await download.cancel();

		await expect(released).resolves.toBeUndefined();
	});

	it('is for Staff and Admins only', async () => {
		for (const actor of await outsiders()) {
			await expect(downloadAllAudio(actor, db, storage)).rejects.toMatchObject({
				code: 'not_permitted'
			});
			await expect(downloadAudioChangedSince(actor, db, storage, new Date())).rejects.toMatchObject(
				{
					code: 'not_permitted'
				}
			);
		}
	});
});
