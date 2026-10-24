import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAudioStorage, type AudioStorage } from '#lib/server/audio/audio-storage.ts';
import {
	attachAudioTrack,
	editAct,
	getAudioTrack,
	getMyAct,
	registerAct,
	removeAudioTrack,
	setRegistrationOpen,
	type AudioUpload
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aStaffMember,
	aUserWithNoRole,
	actDetails,
	anActInState,
	anAdmin
} from '../../../test/factories.ts';

let root: string;
let storage: AudioStorage;

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), 'audio-'));
	storage = createAudioStorage(root);
	await setRegistrationOpen(await anAdmin(), db, true);
});

afterEach(() => rm(root, { recursive: true, force: true }));

function track(
	name = 'song.mp3',
	options: { type?: string; contents?: string; size?: number } = {}
): AudioUpload {
	const file = new File([options.contents ?? 'audio bytes'], name, {
		type: options.type ?? 'audio/mpeg'
	});
	return options.size === undefined
		? file
		: { name: file.name, type: file.type, size: options.size, stream: () => file.stream() };
}

async function aRegisteredAct() {
	const owner = await aUserWithNoRole();
	const act = await registerAct(owner, db, actDetails());
	return { owner, act };
}

async function text(key: string) {
	return new Response(await storage.get(key)).text();
}

describe('attaching an Audio Track', () => {
	it('stores the file and records its details on the Act', async () => {
		const { owner, act } = await aRegisteredAct();

		await attachAudioTrack(owner, db, storage, act.id, track('My Song.mp3'));

		const stored = await getAudioTrack(owner, db, act.id);
		expect(stored).toMatchObject({
			originalFilename: 'My Song.mp3',
			contentType: 'audio/mpeg',
			size: 'audio bytes'.length
		});
		expect(stored?.storageKey).toMatch(new RegExp(`^${act.id}/.+\\.mp3$`));
		expect(await text(stored!.storageKey)).toBe('audio bytes');
	});

	it('has no Audio Track until one is attached', async () => {
		const { owner, act } = await aRegisteredAct();

		expect(await getAudioTrack(owner, db, act.id)).toBeNull();
	});

	it('replaces the previous track, leaving no orphaned file', async () => {
		const { owner, act } = await aRegisteredAct();
		await attachAudioTrack(owner, db, storage, act.id, track('one.mp3', { contents: 'first' }));
		await attachAudioTrack(
			owner,
			db,
			storage,
			act.id,
			track('two.wav', { type: 'audio/wav', contents: 'second' })
		);

		const stored = await getAudioTrack(owner, db, act.id);
		expect(stored).toMatchObject({ originalFilename: 'two.wav', contentType: 'audio/wav' });
		expect(await text(stored!.storageKey)).toBe('second');
		expect(await storage.list()).toEqual([stored!.storageKey]);
	});

	it('keeps the previous track when the new file cannot be stored', async () => {
		const { owner, act } = await aRegisteredAct();
		await attachAudioTrack(owner, db, storage, act.id, track('one.mp3', { contents: 'first' }));
		const before = await getAudioTrack(owner, db, act.id);

		const failing: AudioStorage = {
			...storage,
			put: () => Promise.reject(new Error('disk full'))
		};
		await expect(attachAudioTrack(owner, db, failing, act.id, track('two.mp3'))).rejects.toThrow(
			'disk full'
		);

		expect(await getAudioTrack(owner, db, act.id)).toEqual(before);
		expect(await storage.list()).toEqual([before!.storageKey]);
	});
});

describe('removing an Audio Track', () => {
	it('deletes the file and the record', async () => {
		const { owner, act } = await aRegisteredAct();
		await attachAudioTrack(owner, db, storage, act.id, track());

		await removeAudioTrack(owner, db, storage, act.id);

		expect(await getAudioTrack(owner, db, act.id)).toBeNull();
		expect(await storage.list()).toEqual([]);
	});

	it('does nothing when the Act has no track', async () => {
		const { owner, act } = await aRegisteredAct();

		await removeAudioTrack(owner, db, storage, act.id);

		expect(await getAudioTrack(owner, db, act.id)).toBeNull();
	});
});

describe('which files are accepted', () => {
	it.each([
		['song.mp3', 'audio/mpeg'],
		['SONG.MP3', 'audio/mp3'],
		['song.m4a', 'audio/mp4'],
		['song.m4a', 'audio/x-m4a'],
		['song.aac', 'audio/aac'],
		['song.wav', 'audio/x-wav'],
		['song.ogg', 'audio/ogg'],
		['song.flac', 'audio/flac'],
		['song.flac', 'audio/x-flac'],
		['song.mp3', ''],
		['song.wav', 'application/octet-stream'],
		['song.m4a', 'audio/x-mp4a-latm']
	])('accepts %s as %s', async (name, type) => {
		const { owner, act } = await aRegisteredAct();

		await attachAudioTrack(owner, db, storage, act.id, track(name, { type }));

		expect(await getAudioTrack(owner, db, act.id)).toMatchObject({ originalFilename: name });
	});

	it.each([
		['notes.txt', 'text/plain'],
		['song.mp3', 'text/plain'],
		['movie.mp4', 'video/mp4'],
		['song.exe', 'audio/mpeg'],
		['song', 'audio/mpeg']
	])('rejects %s as %s with a clear message', async (name, type) => {
		const { owner, act } = await aRegisteredAct();

		await expect(
			attachAudioTrack(owner, db, storage, act.id, track(name, { type }))
		).rejects.toMatchObject({
			code: 'validation_failure',
			message: expect.stringContaining('mp3')
		});
		expect(await storage.list()).toEqual([]);
	});

	it('accepts up to 100 MB and rejects anything larger', async () => {
		const { owner, act } = await aRegisteredAct();
		const limit = 100 * 1024 * 1024;

		await attachAudioTrack(owner, db, storage, act.id, track('big.mp3', { size: limit }));

		await expect(
			attachAudioTrack(owner, db, storage, act.id, track('bigger.mp3', { size: limit + 1 }))
		).rejects.toMatchObject({
			code: 'validation_failure',
			message: expect.stringContaining('100')
		});
	});
});

describe('the size limit', () => {
	function zeros(bytes: number): ReadableStream<Uint8Array> {
		const chunk = new Uint8Array(1024 * 1024);
		let left = bytes;
		return new ReadableStream({
			pull(controller) {
				if (left <= 0) return controller.close();
				const n = Math.min(left, chunk.length);
				controller.enqueue(chunk.subarray(0, n));
				left -= n;
			}
		});
	}

	it('counts the bytes actually received, not the size the client declared', async () => {
		const { owner, act } = await aRegisteredAct();
		const limit = 100 * 1024 * 1024;
		const liar: AudioUpload = {
			name: 'liar.mp3',
			type: 'audio/mpeg',
			size: 10,
			stream: () => zeros(limit + 1)
		};

		await expect(attachAudioTrack(owner, db, storage, act.id, liar)).rejects.toMatchObject({
			code: 'validation_failure',
			message: expect.stringContaining('100')
		});
		expect(await getAudioTrack(owner, db, act.id)).toBeNull();
		expect(await storage.list()).toEqual([]);
	});
});

describe('registering or editing an Act with an Audio Track is all-or-nothing', () => {
	const failingStorage = (): AudioStorage => ({
		...storage,
		put: async () => {
			throw new Error('disk full');
		}
	});

	it('does not register the Act when the upload fails', async () => {
		const owner = await aUserWithNoRole();

		await expect(
			registerAct(owner, db, actDetails(), { audio: { storage: failingStorage(), file: track() } })
		).rejects.toThrow('disk full');

		expect(await getMyAct(owner, db)).toBeNull();
	});

	it('does not register the Act when the file is not valid audio', async () => {
		const owner = await aUserWithNoRole();

		await expect(
			registerAct(owner, db, actDetails(), {
				audio: { storage, file: track('notes.txt', { type: 'text/plain' }) }
			})
		).rejects.toMatchObject({ code: 'validation_failure' });

		expect(await getMyAct(owner, db)).toBeNull();
	});

	it('registers the Act and stores the track together', async () => {
		const owner = await aUserWithNoRole();

		const act = await registerAct(owner, db, actDetails(), { audio: { storage, file: track() } });

		expect(await getAudioTrack(owner, db, act.id)).toMatchObject({ originalFilename: 'song.mp3' });
	});

	it('leaves the Act unchanged when the upload fails during an edit', async () => {
		const { owner, act } = await aRegisteredAct();

		await expect(
			editAct(owner, db, act.id, actDetails({ firstName: 'Changed' }), {
				audio: { storage: failingStorage(), file: track() }
			})
		).rejects.toThrow('disk full');

		expect(await getMyAct(owner, db)).toMatchObject({ firstName: 'Sam' });
	});
});

describe('who may change an Audio Track, and when', () => {
	it("won't let someone else change the Act's track", async () => {
		const { act } = await aRegisteredAct();
		const stranger = await aUserWithNoRole();

		await expect(attachAudioTrack(stranger, db, storage, act.id, track())).rejects.toMatchObject({
			code: 'not_permitted'
		});
		await expect(removeAudioTrack(stranger, db, storage, act.id)).rejects.toMatchObject({
			code: 'not_permitted'
		});
		expect(await getAudioTrack(stranger, db, act.id)).toBeNull();
	});

	it('locks the owner out once the Act is Checked In, but not an Admin', async () => {
		const { act, owner } = await anActInState('checked_in');

		await expect(attachAudioTrack(owner, db, storage, act.id, track())).rejects.toMatchObject({
			code: 'act_locked'
		});

		await attachAudioTrack(await anAdmin(), db, storage, act.id, track());
		expect(await getAudioTrack(owner, db, act.id)).not.toBeNull();
		await expect(removeAudioTrack(owner, db, storage, act.id)).rejects.toMatchObject({
			code: 'act_locked'
		});
	});

	it('locks the owner out while Registration Open is off', async () => {
		const { owner, act } = await aRegisteredAct();
		await attachAudioTrack(owner, db, storage, act.id, track());
		await setRegistrationOpen(await anAdmin(), db, false);

		await expect(attachAudioTrack(owner, db, storage, act.id, track())).rejects.toMatchObject({
			code: 'registration_closed'
		});
		await expect(removeAudioTrack(owner, db, storage, act.id)).rejects.toMatchObject({
			code: 'registration_closed'
		});

		const admin = await anAdmin();
		await removeAudioTrack(admin, db, storage, act.id);
		expect(await getAudioTrack(admin, db, act.id)).toBeNull();
	});

	it('does not let staff change tracks', async () => {
		const { act } = await aRegisteredAct();

		await expect(
			attachAudioTrack(await aStaffMember(), db, storage, act.id, track())
		).rejects.toMatchObject({ code: 'not_permitted' });
	});
});
