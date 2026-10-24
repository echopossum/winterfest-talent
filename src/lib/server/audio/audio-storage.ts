import { randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';

/**
 * Where Audio Tracks live (ADR 0002): files under one root directory, keyed `<act id>/<uuid>.<ext>`.
 * The only code that touches the audio directory; swapping in object storage means replacing this.
 */
export type AudioStorage = {
	/** Streams `data` to a new file for the Act and returns its storage key. */
	put(
		actId: string,
		extension: string,
		data: Readable | ReadableStream<Uint8Array>
	): Promise<string>;
	/** Streams a stored file; rejects when the key doesn't exist. */
	get(key: string): Promise<ReadableStream<Uint8Array>>;
	/** Removes a stored file. A missing file is not an error. */
	delete(key: string): Promise<void>;
	/** Every stored key. */
	list(): Promise<string[]>;
};

export function createAudioStorage(root: string): AudioStorage {
	const base = resolve(root);

	function pathFor(key: string): string {
		const path = resolve(base, key);
		if (!path.startsWith(base + sep)) throw new Error(`Invalid audio storage key: ${key}`);
		return path;
	}

	return {
		async put(actId, extension, data) {
			const key = `${actId}/${randomUUID()}.${extension}`;
			const path = pathFor(key);
			await mkdir(dirname(path), { recursive: true });

			const source = data instanceof Readable ? data : Readable.fromWeb(data as WebReadableStream);
			try {
				await pipeline(source, createWriteStream(path));
			} catch (e) {
				await rm(path, { force: true });
				throw e;
			}
			return key;
		},

		async get(key) {
			const path = pathFor(key);
			const stream = createReadStream(path);
			// Surface a missing file now rather than on first read.
			await new Promise<void>((done, fail) => {
				stream.once('open', () => done());
				stream.once('error', fail);
			});
			return Readable.toWeb(stream) as ReadableStream<Uint8Array>;
		},

		async delete(key) {
			await rm(pathFor(key), { force: true });
		},

		async list() {
			const entries = await readdir(base, { recursive: true, withFileTypes: true }).catch(
				(e: NodeJS.ErrnoException) => {
					if (e.code === 'ENOENT') return [];
					throw e;
				}
			);
			return entries
				.filter((entry) => entry.isFile())
				.map((entry) =>
					join(entry.parentPath, entry.name)
						.slice(base.length + 1)
						.split(sep)
						.join('/')
				);
		}
	};
}
