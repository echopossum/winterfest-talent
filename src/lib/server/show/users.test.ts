import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { acts, scorecards, user } from '#lib/server/db/schema.ts';
import { lockActLifecycle } from '#lib/server/show/act-lifecycle.ts';
import {
	createCategory,
	deleteAccount,
	deleteScorecard,
	listUsers,
	moveAct,
	registerAct,
	setRegistrationOpen,
	setUserRole,
	submitScorecard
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

async function roleOf(userId: string) {
	const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId));
	return row.role;
}

async function aLeadPerformer() {
	const admin = await anAdmin();
	await setRegistrationOpen(admin, db, true);
	const owner = await aUserWithNoRole();
	const act = await registerAct(owner, db, actDetails());
	return { owner, act };
}

describe('Users and roles', () => {
	it('lists every account with name, email, role and whether it owns an active Act', async () => {
		const admin = await anAdmin();
		const { owner } = await aLeadPerformer();
		const plain = await aUserWithNoRole();

		const users = await listUsers(admin, db);

		const byId = new Map(users.map((u) => [u.id, u]));
		expect(byId.get(owner.userId)).toMatchObject({ role: null, hasActiveAct: true });
		expect(byId.get(plain.userId)).toMatchObject({ role: null, hasActiveAct: false });
		expect(byId.get(admin.userId)).toMatchObject({ role: 'admin', hasActiveAct: false });
		expect(byId.get(plain.userId)).toHaveProperty('name');
		expect(byId.get(plain.userId)).toHaveProperty('email');
	});

	it('is visible only to Admins', async () => {
		for (const actor of [anAnonymousVisitor(), await aStaffMember(), await aJudge()]) {
			await expect(listUsers(actor, db)).rejects.toMatchObject({ code: 'not_permitted' });
		}
	});

	it('lets an Admin give Staff, Judge, or Admin, and remove a role', async () => {
		const admin = await anAdmin();
		const target = await aUserWithNoRole();

		for (const role of ['staff', 'judge', 'admin', null] as const) {
			const result = await setUserRole(admin, db, { userId: target.userId, role });
			expect(result).toEqual({ status: 'changed' });
			expect(await roleOf(target.userId)).toBe(role);
		}
	});

	it('refuses anyone but an Admin', async () => {
		const target = await aUserWithNoRole();
		for (const actor of [
			anAnonymousVisitor(),
			await aUserWithNoRole(),
			await aStaffMember(),
			await aJudge()
		]) {
			await expect(
				setUserRole(actor, db, { userId: target.userId, role: 'admin' })
			).rejects.toMatchObject({ code: 'not_permitted' });
		}
		expect(await roleOf(target.userId)).toBeNull();
	});

	it('warns before giving a role to an account that owns an active Act, and honors an override', async () => {
		const admin = await anAdmin();
		const { owner } = await aLeadPerformer();

		const result = await setUserRole(admin, db, { userId: owner.userId, role: 'judge' });
		expect(result.status).toBe('warning');
		expect(await roleOf(owner.userId)).toBeNull();

		const confirmed = await setUserRole(admin, db, {
			userId: owner.userId,
			role: 'judge',
			confirm: true
		});
		expect(confirmed).toEqual({ status: 'changed' });
		expect(await roleOf(owner.userId)).toBe('judge');
	});

	it('does not warn when the Act is Withdrawn or when removing a role', async () => {
		const admin = await anAdmin();
		const { owner, act } = await aLeadPerformer();
		await moveAct(owner, db, act.id, 'withdraw');

		expect(await setUserRole(admin, db, { userId: owner.userId, role: 'staff' })).toEqual({
			status: 'changed'
		});

		const second = await aUserWithNoRole();
		await registerAct(second, db, actDetails());
		await setUserRole(admin, db, { userId: second.userId, role: 'staff', confirm: true });
		expect(await setUserRole(admin, db, { userId: second.userId, role: null })).toEqual({
			status: 'changed'
		});
	});

	it('rejects removing the Admin role from the last Admin', async () => {
		const only = await anAdmin();

		for (const role of [null, 'staff', 'judge'] as const) {
			await expect(setUserRole(only, db, { userId: only.userId, role })).rejects.toMatchObject({
				code: 'last_admin'
			});
		}
		expect(await roleOf(only.userId)).toBe('admin');

		const another = await anAdmin();
		await setUserRole(only, db, { userId: only.userId, role: null });
		expect(await roleOf(only.userId)).toBeNull();
		expect(await roleOf(another.userId)).toBe('admin');
	});

	it('reports a missing account as a validation failure', async () => {
		const admin = await anAdmin();
		await expect(setUserRole(admin, db, { userId: 'nobody', role: 'staff' })).rejects.toMatchObject(
			{ code: 'validation_failure' }
		);
	});
});

describe('deleting an account that has Scorecards', () => {
	it('is blocked for a Judge who has Scorecards, and keeps them', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const { id } = await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });
		const { act } = await anActInState('performed');
		await submitScorecard(judge, db, { actId: act.id, scores: [{ categoryId: id, score: 7 }] });

		await expect(deleteAccount(admin, db, { userId: judge.userId })).rejects.toMatchObject({
			code: 'validation_failure',
			message: expect.stringContaining('Scorecards')
		});

		expect(await db.select().from(scorecards)).toHaveLength(1);
		expect(await roleOf(judge.userId)).toBe('judge');
	});

	it('is blocked for an Admin who entered Scorecards on behalf of a Judge', async () => {
		const admin = await anAdmin();
		const other = await anAdmin();
		const judge = await aJudge();
		const { id } = await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });
		const { act } = await anActInState('performed');
		await submitScorecard(admin, db, {
			actId: act.id,
			judgeId: judge.userId,
			scores: [{ categoryId: id, score: 7 }]
		});

		await expect(deleteAccount(other, db, { userId: admin.userId })).rejects.toMatchObject({
			code: 'validation_failure'
		});
		expect(await db.select().from(scorecards)).toHaveLength(1);
	});

	it('works once an Admin has deleted the Scorecards', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const { id } = await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });
		const { act } = await anActInState('performed');
		await submitScorecard(judge, db, { actId: act.id, scores: [{ categoryId: id, score: 7 }] });
		const [card] = await db.select().from(scorecards);
		await deleteScorecard(admin, db, { scorecardId: card.id });

		await deleteAccount(admin, db, { userId: judge.userId });

		expect(await db.select().from(user).where(eq(user.id, judge.userId))).toHaveLength(0);
	});
});

describe('deleting an account that owns Acts', () => {
	async function actRow(id: string) {
		const [row] = await db.select().from(acts).where(eq(acts.id, id));
		return row;
	}

	it.each(['registered', 'checked_in'] as const)(
		'withdraws a %s Act, sets its withdrawn time and detaches it',
		async (status) => {
			const admin = await anAdmin();
			const { act, owner } = await anActInState(status);

			await deleteAccount(admin, db, { userId: owner.userId });

			const row = await actRow(act.id);
			expect(row.status).toBe('withdrawn');
			expect(row.withdrawnAt).toBeInstanceOf(Date);
			expect(row.ownerId).toBeNull();
		}
	);

	it('keeps a Performed Act in Results, detached from the deleted account', async () => {
		const admin = await anAdmin();
		const { act, owner } = await anActInState('performed');

		await deleteAccount(admin, db, { userId: owner.userId });

		const row = await actRow(act.id);
		expect(row.status).toBe('performed');
		expect(row.withdrawnAt).toBeNull();
		expect(row.ownerId).toBeNull();
	});

	it('leaves a scored Act that has not Performed active, detached, with its Scorecards', async () => {
		const admin = await anAdmin();
		const { act, owner } = await anActInState('checked_in');
		const { id: categoryId } = await createCategory(admin, db, {
			name: `Category ${crypto.randomUUID()}`,
			maximum: 10,
			bonus: false
		});
		await submitScorecard(await aJudge(), db, {
			actId: act.id,
			scores: [{ categoryId, score: 5 }]
		});

		await deleteAccount(admin, db, { userId: owner.userId });

		const row = await actRow(act.id);
		expect(row.status).toBe('checked_in');
		expect(row.withdrawnAt).toBeNull();
		expect(row.ownerId).toBeNull();
		expect(await db.select().from(scorecards).where(eq(scorecards.actId, act.id))).toHaveLength(1);
	});

	it('detaches an already Withdrawn Act without changing its withdrawn time', async () => {
		const admin = await anAdmin();
		const at = new Date('2026-01-01T00:00:00Z');
		const { act, owner } = await anActInState('withdrawn', { at });

		await deleteAccount(admin, db, { userId: owner.userId });

		const row = await actRow(act.id);
		expect(row.withdrawnAt).toEqual(at);
		expect(row.ownerId).toBeNull();
	});

	it('waits for the show-wide lifecycle lock before withdrawing', async () => {
		const admin = await anAdmin();
		const { act, owner } = await anActInState('checked_in');

		let deleting: Promise<unknown> | undefined;
		let settled = false;
		await db.transaction(async (tx) => {
			await lockActLifecycle(tx);
			deleting = deleteAccount(admin, db, { userId: owner.userId }).finally(() => (settled = true));
			deleting.catch(() => {});
			await new Promise((resolve) => setTimeout(resolve, 300));
			expect(settled).toBe(false);
			expect((await actRow(act.id)).status).toBe('checked_in');
		});

		await deleting;
		expect((await actRow(act.id)).status).toBe('withdrawn');
	});
});
