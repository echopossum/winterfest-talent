import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	getBackstage,
	listRunningOrder,
	listScorableActs,
	moveAct,
	registerAct,
	setRegistrationOpen,
	type ActDetailsInput,
	type Actor
} from '#lib/server/show/index.ts';
import { acts } from '#lib/server/db/schema.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	actDetails,
	anActInState,
	anAdmin,
	anAnonymousVisitor,
	actNow
} from '../../../test/factories.ts';

beforeEach(async () => {
	await setRegistrationOpen(await anAdmin(), db, true);
});

async function anAct(overrides: Partial<ActDetailsInput> = {}) {
	return registerAct(await aUserWithNoRole(), db, actDetails(overrides));
}

async function queued(staff: Actor, count: number) {
	const created = [];
	for (let i = 0; i < count; i++) {
		const act = await anAct();
		await moveAct(staff, db, act.id, 'checkIn');
		created.push(act);
	}
	return created;
}

const order = async (actor: Actor) => (await listRunningOrder(actor, db)).map((e) => e.stageNumber);

const stageNumbers = (list: { stageNumber: number }[]) => list.map((a) => a.stageNumber);

describe('the Backstage view', () => {
	it('shows the On Stage Act and the next five Acts, leaving out Registered ones', async () => {
		const staff = await aStaffMember();
		const created = await queued(staff, 7);
		await anAct();

		const view = await getBackstage(staff, db);

		expect(view.onStage?.stageNumber).toBe(created[0].stageNumber);
		expect(stageNumbers(view.next)).toEqual(stageNumbers(created.slice(1, 6)));
		expect(view.recentlyPerformed).toEqual([]);
	});

	it('has no On Stage Act when the queue is empty', async () => {
		const view = await getBackstage(await aStaffMember(), db);
		expect(view).toEqual({ onStage: null, next: [], recentlyPerformed: [] });
	});

	it('lists the five most recently performed Acts, most recent first', async () => {
		const staff = await aStaffMember();
		const created = await queued(staff, 7);
		for (const act of created) await moveAct(staff, db, act.id, 'markPerformed');

		const view = await getBackstage(staff, db);

		expect(stageNumbers(view.recentlyPerformed)).toEqual(stageNumbers(created.slice(2).reverse()));
	});

	it('orders Acts performed at the same moment by Stage Number, highest first', async () => {
		const staff = await aStaffMember();
		const created = await queued(staff, 3);
		const tie = new Date('2030-01-01T20:00:00Z');
		for (const act of [created[1], created[2], created[0]]) {
			await moveAct(staff, db, act.id, 'markPerformed', { now: tie });
		}

		const view = await getBackstage(staff, db);

		expect(stageNumbers(view.recentlyPerformed)).toEqual(stageNumbers([...created].reverse()));
	});
});

describe('marking an Act performed', () => {
	it('sets Performed and performed_at and advances the next Act On Stage', async () => {
		const staff = await aStaffMember();
		const [a, b] = await queued(staff, 2);

		await moveAct(staff, db, a.id, 'markPerformed');
		const done = await actNow(a.id);

		expect(done.status).toBe('performed');
		expect(done.performedAt).toBeInstanceOf(Date);
		expect(await order(staff)).toEqual([b.stageNumber]);
		expect((await getBackstage(staff, db)).onStage?.stageNumber).toBe(b.stageNumber);
	});

	it('rejects an Act that is not Checked In', async () => {
		const staff = await aStaffMember();
		const registered = await anAct();
		const [queuedAct] = await queued(staff, 1);
		await moveAct(staff, db, queuedAct.id, 'markPerformed');
		const invalid = expect.objectContaining({ code: 'invalid_act_state' });

		await expect(moveAct(staff, db, registered.id, 'markPerformed')).rejects.toEqual(invalid);
		await expect(moveAct(staff, db, queuedAct.id, 'markPerformed')).rejects.toEqual(invalid);
	});
});

describe('sending an Act to the back', () => {
	it('moves the Act to the end of the Running Order, status unchanged', async () => {
		const staff = await aStaffMember();
		const [a, b, c] = await queued(staff, 3);

		await moveAct(staff, db, a.id, 'sendToBack');
		const moved = await actNow(a.id);

		expect(moved.status).toBe('checked_in');
		expect(await order(staff)).toEqual([b.stageNumber, c.stageNumber, a.stageNumber]);
	});

	it('rejects an Act that is not Checked In', async () => {
		const staff = await aStaffMember();
		const registered = await anAct();

		await expect(moveAct(staff, db, registered.id, 'sendToBack')).rejects.toEqual(
			expect.objectContaining({ code: 'invalid_act_state' })
		);
	});
});

describe('undoing Performed', () => {
	it('returns the Act to its previous position with its existing queued time', async () => {
		const staff = await aStaffMember();
		const [a, b, c] = await queued(staff, 3);
		const [before] = await db.select().from(acts).where(eq(acts.id, a.id));
		await moveAct(staff, db, a.id, 'markPerformed');
		await moveAct(staff, db, b.id, 'markPerformed');

		await moveAct(staff, db, b.id, 'undoPerformed');
		const restored = await actNow(b.id);

		expect(restored.status).toBe('checked_in');
		expect(restored.performedAt).toBeNull();
		expect(await order(staff)).toEqual([b.stageNumber, c.stageNumber]);
		await moveAct(staff, db, a.id, 'undoPerformed');
		expect(await order(staff)).toEqual([a.stageNumber, b.stageNumber, c.stageNumber]);
		const [after] = await db.select().from(acts).where(eq(acts.id, a.id));
		expect(after.queuedAt).toEqual(before.queuedAt);
	});

	it('rejects an Act that has not Performed', async () => {
		const staff = await aStaffMember();
		const [a] = await queued(staff, 1);

		await expect(moveAct(staff, db, a.id, 'undoPerformed')).rejects.toEqual(
			expect.objectContaining({ code: 'invalid_act_state' })
		);
	});
});

describe('who can use Backstage', () => {
	const allowed = [
		['Staff', aStaffMember],
		['an Admin', anAdmin]
	] as const;
	const denied = [
		['a Judge', aJudge],
		['an account with no role', aUserWithNoRole],
		['an anonymous visitor', async () => anAnonymousVisitor()]
	] as const;

	it.each(allowed)('permits %s', async (_name, make) => {
		const actor = await make();
		const [a, b] = await queued(await aStaffMember(), 2);

		expect((await getBackstage(actor, db)).onStage?.id).toBe(a.id);
		await moveAct(actor, db, a.id, 'sendToBack');
		await moveAct(actor, db, b.id, 'markPerformed');
		await moveAct(actor, db, b.id, 'undoPerformed');
		expect(await order(actor)).toEqual([b.stageNumber, a.stageNumber]);
	});

	it.each(denied)('refuses %s every operation', async (_name, make) => {
		const actor = await make();
		const [a] = await queued(await aStaffMember(), 1);
		const notPermitted = expect.objectContaining({ code: 'not_permitted' });

		await expect(getBackstage(actor, db)).rejects.toEqual(notPermitted);
		await expect(moveAct(actor, db, a.id, 'markPerformed')).rejects.toEqual(notPermitted);
		await expect(moveAct(actor, db, a.id, 'sendToBack')).rejects.toEqual(notPermitted);
		await expect(moveAct(actor, db, a.id, 'undoPerformed')).rejects.toEqual(notPermitted);
	});
});

describe('the stage as Backstage and Judging see it', () => {
	it('agrees on the most recently Performed Act after Performed is marked, undone and withdrawn', async () => {
		const staff = await aStaffMember();
		const judge = await aJudge();
		const admin = await anAdmin();
		const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);
		const first = await anActInState('performed', { at: minutesAgo(30) });
		const second = await anActInState('performed', { at: minutesAgo(20) });
		const third = await anActInState('performed', { at: minutesAgo(10) });

		const justPerformed = async () =>
			(await listScorableActs(judge, db)).acts.find((a) => a.status === 'justPerformed')?.id;
		const latestOnBackstage = async () => (await getBackstage(staff, db)).recentlyPerformed[0]?.id;

		expect(await latestOnBackstage()).toBe(third.act.id);
		expect(await justPerformed()).toBe(third.act.id);

		await moveAct(staff, db, third.act.id, 'undoPerformed');
		expect(await latestOnBackstage()).toBe(second.act.id);
		expect(await justPerformed()).toBe(second.act.id);

		await moveAct(staff, db, third.act.id, 'markPerformed');
		await moveAct(admin, db, third.act.id, 'withdraw');
		expect(await latestOnBackstage()).toBe(second.act.id);
		expect(await justPerformed()).toBe(second.act.id);

		await moveAct(admin, db, second.act.id, 'withdraw');
		expect(await latestOnBackstage()).toBe(first.act.id);
		expect(await justPerformed()).toBe(first.act.id);
	});
});
