import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAudioStorage, type AudioStorage } from './audio-storage.ts';

let root: string;
let storage: AudioStorage;

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), 'audio-'));
	storage = createAudioStorage(root);
});

afterEach(() => rm(root, { recursive: true, force: true }));

async function read(stream: ReadableStream<Uint8Array>) {
	return Buffer.from(await new Response(stream).arrayBuffer()).toString();
}

const actId = '11111111-1111-4111-8111-111111111111';

describe('audio storage', () => {
	it('stores a file as <act id>/<uuid>.<ext> and streams it back', async () => {
		const key = await storage.put(actId, 'mp3', Readable.from([Buffer.from('some audio')]));

		expect(key).toMatch(new RegExp(`^${actId}/[0-9a-f-]{36}\\.mp3$`));
		expect(await read(await storage.get(key))).toBe('some audio');
	});

	it('deletes a file, and deleting a missing one is fine', async () => {
		const key = await storage.put(actId, 'wav', Readable.from([Buffer.from('x')]));

		await storage.delete(key);
		await storage.delete(key);

		expect(await storage.list()).toEqual([]);
		await expect(storage.get(key)).rejects.toThrow();
	});

	it('lists every stored key', async () => {
		const other = '22222222-2222-4222-8222-222222222222';
		const a = await storage.put(actId, 'mp3', Readable.from([Buffer.from('a')]));
		const b = await storage.put(other, 'flac', Readable.from([Buffer.from('b')]));

		expect((await storage.list()).sort()).toEqual([a, b].sort());
	});

	it('lists nothing when the root does not exist yet', async () => {
		expect(await createAudioStorage(join(root, 'missing')).list()).toEqual([]);
	});

	it('refuses keys that escape the root', async () => {
		await expect(storage.get('../../etc/passwd')).rejects.toThrow();
		await expect(storage.delete('../x')).rejects.toThrow();
	});
});
