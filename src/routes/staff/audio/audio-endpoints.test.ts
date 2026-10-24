import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudioStorage, type AudioStorage } from '#lib/server/audio/audio-storage.ts';
import { attachAudioTrack, registerAct, setRegistrationOpen } from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	actDetails,
	anAdmin
} from '../../../test/factories.ts';
import { GET as downloadAll } from './download-all/+server.ts';
import { GET as downloadChanged } from './download-changed/+server.ts';
import { GET as downloadOne } from './download/[actId]/+server.ts';

// HTTP-level tests: the real handlers and adapter run; only the request's session, the database
// handle and the audio directory are supplied by the test.
const session = vi.hoisted(() => ({ userId: null as string | null }));
const store = vi.hoisted(() => ({ storage: undefined as unknown as AudioStorage }));

vi.mock('$app/server', () => ({
	getRequestEvent: () => ({ locals: { user: session.userId ? { id: session.userId } : null } })
}));
vi.mock('#lib/server/db/index.ts', async () => ({
	db: (await import('../../../test/db.ts')).db
}));
vi.mock('#lib/server/audio/index.ts', () => ({
	get audioStorage() {
		return store.storage;
	}
}));

let root: string;

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), 'audio-http-'));
	store.storage = createAudioStorage(root);
	session.userId = null;
	await setRegistrationOpen(await anAdmin(), db, true);
});

afterEach(() => rm(root, { recursive: true, force: true }));

async function anActWithTrack() {
	const owner = await aUserWithNoRole();
	const act = await registerAct(owner, db, actDetails());
	await attachAudioTrack(
		owner,
		db,
		store.storage,
		act.id,
		new File(['audio bytes'], 'song.mp3', { type: 'audio/mpeg' })
	);
	return act;
}

type Handler = (event: never) => Promise<Response>;

const endpoints: [string, (actId: string) => Promise<Response>][] = [
	['download one', (actId) => (downloadOne as Handler)({ params: { actId } } as never)],
	['download all', () => (downloadAll as Handler)({} as never)],
	[
		'download changed',
		() =>
			(downloadChanged as Handler)({
				url: new URL('http://localhost/staff/audio/download-changed?since=2000-01-01T00:00:00Z')
			} as never)
	]
];

describe.each(endpoints)('audio endpoint: %s', (_name, call) => {
	it('answers 401 to a visitor who is not signed in', async () => {
		const act = await anActWithTrack();

		await expect(call(act.id)).rejects.toMatchObject({ status: 401 });
	});

	it.each([
		['an account with no role', aUserWithNoRole],
		['a Judge', aJudge]
	])('answers 403 to %s', async (_who, create) => {
		const act = await anActWithTrack();
		session.userId = (await create()).userId;

		await expect(call(act.id)).rejects.toMatchObject({ status: 403 });
	});

	it.each([
		['Staff', aStaffMember],
		['an Admin', anAdmin]
	])('serves %s', async (_who, create) => {
		const act = await anActWithTrack();
		session.userId = (await create()).userId;

		const response = await call(act.id);

		expect(response.status).toBe(200);
		expect(response.headers.get('content-disposition')).toContain('attachment');
		expect(response.headers.get('cache-control')).toContain('no-store');
	});
});

describe('audio endpoint input checks', () => {
	it('answers 404 to a malformed Act id', async () => {
		session.userId = (await aStaffMember()).userId;

		await expect(
			(downloadOne as Handler)({ params: { actId: 'not-an-id' } } as never)
		).rejects.toMatchObject({ status: 404 });
	});

	it('answers 409 for an Act with no Audio Track', async () => {
		session.userId = (await aStaffMember()).userId;

		await expect(
			(downloadOne as Handler)({ params: { actId: randomUUID() } } as never)
		).rejects.toMatchObject({ status: 409 });
	});

	it('answers 400 to a "since" time that is not a time', async () => {
		session.userId = (await aStaffMember()).userId;

		await expect(
			(downloadChanged as Handler)({
				url: new URL('http://localhost/staff/audio/download-changed?since=soon')
			} as never)
		).rejects.toMatchObject({ status: 400 });
	});
});
