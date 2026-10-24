import { describe, expect, it } from 'vitest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { createAudioStorage } from '#lib/server/audio/audio-storage.ts';
import { acts } from '#lib/server/db/schema.ts';
import {
	attachAudioTrack,
	DomainError,
	editAct,
	getAudioTrack,
	listAllActs,
	moveAct,
	removeAudioTrack,
	setRegistrationOpen,
	type Actor
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	actDetails,
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anActInState,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

describe('the Admin Act list', () => {
	it('includes Acts in every state, by Stage Number', async () => {
		const admin = await anAdmin();
		const states = ['registered', 'checked_in', 'performed', 'withdrawn'] as const;
		const made = [];
		for (const status of states) made.push((await anActInState(status)).act);

		const listed = await listAllActs(admin, db, { query: '' });

		expect(listed.map((a) => a.stageNumber)).toEqual(made.map((a) => a.stageNumber));
		expect(listed.map((a) => a.status)).toEqual([...states]);
	});

	it('narrows by search text', async () => {
		const admin = await anAdmin();
		const { act: target } = await anActInState('withdrawn');
		await anActInState('registered');

		const byNumber = await listAllActs(admin, db, { query: String(target.stageNumber) });
		expect(byNumber.map((a) => a.id)).toContain(target.id);

		const none = await listAllActs(admin, db, { query: 'zzzznobody' });
		expect(none).toEqual([]);
	});

	it('rejects everyone who is not an Admin', async () => {
		const actors: Actor[] = [
			anAnonymousVisitor(),
			await aUserWithNoRole(),
			await aStaffMember(),
			await aJudge()
		];
		for (const actor of actors) {
			await expect(listAllActs(actor, db, { query: '' })).rejects.toBeInstanceOf(DomainError);
		}
	});
});

describe('an Admin editing and withdrawing any Act', () => {
	it('edits an Act in every state, even with Registration Open off', async () => {
		const admin = await anAdmin();
		await setRegistrationOpen(admin, db, false);
		for (const status of ['registered', 'checked_in', 'performed', 'withdrawn'] as const) {
			const { act } = await anActInState(status);
			await editAct(admin, db, act.id, actDetails({ council: `Council ${status}` }));
			const [stored] = await db.select().from(acts).where(eq(acts.id, act.id));
			expect(stored).toMatchObject({ council: `Council ${status}`, status });
		}
	});

	it('withdraws an Act in any state', async () => {
		const admin = await anAdmin();
		for (const status of ['registered', 'checked_in', 'performed'] as const) {
			const { act } = await anActInState(status);
			await moveAct(admin, db, act.id, 'withdraw');
			const [stored] = await db.select().from(acts).where(eq(acts.id, act.id));
			expect(stored.status).toBe('withdrawn');
		}
	});
});

describe('restoring a Withdrawn Act', () => {
	it('returns it to Registered with its original Stage Number', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('withdrawn');

		const restored = await moveAct(admin, db, act.id, 'restore');

		expect(restored).toMatchObject({
			stageNumber: act.stageNumber,
			status: 'registered',
			withdrawnAt: null,
			checkedInAt: null,
			queuedAt: null
		});
		const [stored] = await db.select().from(acts).where(eq(acts.id, act.id));
		expect(stored).toMatchObject({ stageNumber: act.stageNumber, status: 'registered' });
	});

	it('is rejected when the owning account already has another non-Withdrawn Act', async () => {
		const admin = await anAdmin();
		const { act, owner } = await anActInState('withdrawn');
		await anActInState('registered', { owner });

		await expect(moveAct(admin, db, act.id, 'restore')).rejects.toMatchObject({
			code: 'already_has_act'
		});
		const [stored] = await db.select().from(acts).where(eq(acts.id, act.id));
		expect(stored.status).toBe('withdrawn');
	});

	it('is rejected for an Act that is not Withdrawn', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('registered');

		await expect(moveAct(admin, db, act.id, 'restore')).rejects.toMatchObject({
			code: 'invalid_act_state'
		});
	});

	it('is rejected for everyone who is not an Admin, including the owner', async () => {
		const { act, owner } = await anActInState('withdrawn');
		const actors: Actor[] = [anAnonymousVisitor(), owner, await aStaffMember(), await aJudge()];
		for (const actor of actors) {
			await expect(moveAct(actor, db, act.id, 'restore')).rejects.toMatchObject({
				code: 'not_permitted'
			});
		}
	});
});

describe('an Admin managing the Audio Track of any Act', () => {
	it('replaces and removes it in every state', async () => {
		const admin = await anAdmin();
		const storage = createAudioStorage(await mkdtemp(join(tmpdir(), 'audio-')));
		const file = (name: string) => ({
			name,
			type: 'audio/mpeg',
			size: 3,
			stream: () => new Blob(['abc']).stream()
		});

		for (const status of ['registered', 'checked_in', 'performed', 'withdrawn'] as const) {
			const { act } = await anActInState(status);
			await attachAudioTrack(admin, db, storage, act.id, file('one.mp3'));
			await attachAudioTrack(admin, db, storage, act.id, file('two.mp3'));
			expect(await getAudioTrack(admin, db, act.id)).toMatchObject({ originalFilename: 'two.mp3' });

			await removeAudioTrack(admin, db, storage, act.id);
			expect(await getAudioTrack(admin, db, act.id)).toBeNull();
		}
	});
});
