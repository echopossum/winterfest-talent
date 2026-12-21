import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { acts } from '#lib/server/db/schema.ts';
import {
	DomainError,
	editAct,
	getAdminActView,
	listAllActs,
	moveAct,
	setRegistrationOpen,
	type Actor
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	actDetails,
	actNow,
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

describe('the On Stage Act in the Admin Act list', () => {
	it('is marked on exactly the Act at the top of the Running Order', async () => {
		const admin = await anAdmin();
		const { act: first } = await anActInState('checked_in');
		const { act: second } = await anActInState('checked_in');
		await anActInState('registered');
		await anActInState('performed');

		const listed = await listAllActs(admin, db, { query: '' });

		expect(listed.filter((a) => a.onStage).map((a) => a.id)).toEqual([first.id]);
		expect(listed.find((a) => a.id === second.id)?.onStage).toBe(false);
	});

	it('is marked on no Act when the Running Order is empty', async () => {
		const admin = await anAdmin();
		await anActInState('registered');
		await anActInState('performed');

		const listed = await listAllActs(admin, db, { query: '' });

		expect(listed.some((a) => a.onStage)).toBe(false);
	});
});

describe('the Restore outcome in the Admin view', () => {
	it('is Performed for a Withdrawn Act that had Performed', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('performed');
		await moveAct(admin, db, act.id, 'withdraw');

		expect((await getAdminActView(admin, db, act.id))?.restoreOutcome).toBe('performed');
		const listed = (await listAllActs(admin, db, { query: '' })).find((a) => a.id === act.id);
		expect(listed?.restoreOutcome).toBe('performed');
	});

	it('is Registered for a Withdrawn Act that had not Performed', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('withdrawn');

		expect((await getAdminActView(admin, db, act.id))?.restoreOutcome).toBe('registered');
	});

	it('is absent for an Act that is not Withdrawn', async () => {
		const admin = await anAdmin();
		for (const status of ['registered', 'checked_in', 'performed'] as const) {
			const { act } = await anActInState(status);
			expect((await getAdminActView(admin, db, act.id))?.restoreOutcome).toBeNull();
		}
	});
});

describe('restoring a Withdrawn Act', () => {
	it('returns it to Registered with its original Stage Number', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('withdrawn');

		await moveAct(admin, db, act.id, 'restore');
		const restored = await actNow(act.id);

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
