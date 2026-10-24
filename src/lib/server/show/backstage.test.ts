import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	checkIn,
	getBackstage,
	listRunningOrder,
	markPerformed,
	registerAct,
	sendToBack,
	setRegistrationOpen,
	undoPerformed,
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
	anAdmin,
	anAnonymousVisitor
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
		await checkIn(staff, db, { actId: act.id });
		created.push(act);
	}
	return created;
}

const order = async (actor: Actor) =>
	(await listRunningOrder(actor, db)).map((e) => e.stageNumber);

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
		for (const act of created) await markPerformed(staff, db, { actId: act.id });

		const view = await getBackstage(staff, db);

		expect(stageNumbers(view.recentlyPerformed)).toEqual(
			stageNumbers(created.slice(2).reverse())
		);
	});
});

describe('marking an Act performed', () => {
	it('sets Performed and performed_at and advances the next Act On Stage', async () => {
		const staff = await aStaffMember();
		const [a, b] = await queued(staff, 2);

		const done = await markPerformed(staff, db, { actId: a.id });

		expect(done.status).toBe('performed');
		expect(done.performedAt).toBeInstanceOf(Date);
		expect(await order(staff)).toEqual([b.stageNumber]);
		expect((await getBackstage(staff, db)).onStage?.stageNumber).toBe(b.stageNumber);
	});

	it('rejects an Act that is not Checked In', async () => {
		const staff = await aStaffMember();
		const registered = await anAct();
		const [queuedAct] = await queued(staff, 1);
		await markPerformed(staff, db, { actId: queuedAct.id });
		const invalid = expect.objectContaining({ code: 'invalid_act_state' });

		await expect(markPerformed(staff, db, { actId: registered.id })).rejects.toEqual(invalid);
		await expect(markPerformed(staff, db, { actId: queuedAct.id })).rejects.toEqual(invalid);
	});
});

describe('sending an Act to the back', () => {
	it('moves the Act to the end of the Running Order, status unchanged', async () => {
		const staff = await aStaffMember();
		const [a, b, c] = await queued(staff, 3);

		const moved = await sendToBack(staff, db, { actId: a.id });

		expect(moved.status).toBe('checked_in');
		expect(await order(staff)).toEqual([b.stageNumber, c.stageNumber, a.stageNumber]);
	});

	it('rejects an Act that is not Checked In', async () => {
		const staff = await aStaffMember();
		const registered = await anAct();

		await expect(sendToBack(staff, db, { actId: registered.id })).rejects.toEqual(
			expect.objectContaining({ code: 'invalid_act_state' })
		);
	});
});

describe('undoing Performed', () => {
	it('returns the Act to its previous position with its existing queued time', async () => {
		const staff = await aStaffMember();
		const [a, b, c] = await queued(staff, 3);
		const [before] = await db.select().from(acts).where(eq(acts.id, a.id));
		await markPerformed(staff, db, { actId: a.id });
		await markPerformed(staff, db, { actId: b.id });

		const restored = await undoPerformed(staff, db, { actId: b.id });

		expect(restored.status).toBe('checked_in');
		expect(restored.performedAt).toBeNull();
		expect(await order(staff)).toEqual([b.stageNumber, c.stageNumber]);
		await undoPerformed(staff, db, { actId: a.id });
		expect(await order(staff)).toEqual([a.stageNumber, b.stageNumber, c.stageNumber]);
		const [after] = await db.select().from(acts).where(eq(acts.id, a.id));
		expect(after.queuedAt).toEqual(before.queuedAt);
	});

	it('rejects an Act that has not Performed', async () => {
		const staff = await aStaffMember();
		const [a] = await queued(staff, 1);

		await expect(undoPerformed(staff, db, { actId: a.id })).rejects.toEqual(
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
		await sendToBack(actor, db, { actId: a.id });
		await markPerformed(actor, db, { actId: b.id });
		await undoPerformed(actor, db, { actId: b.id });
		expect(await order(actor)).toEqual([b.stageNumber, a.stageNumber]);
	});

	it.each(denied)('refuses %s every operation', async (_name, make) => {
		const actor = await make();
		const [a] = await queued(await aStaffMember(), 1);
		const notPermitted = expect.objectContaining({ code: 'not_permitted' });

		await expect(getBackstage(actor, db)).rejects.toEqual(notPermitted);
		await expect(markPerformed(actor, db, { actId: a.id })).rejects.toEqual(notPermitted);
		await expect(sendToBack(actor, db, { actId: a.id })).rejects.toEqual(notPermitted);
		await expect(undoPerformed(actor, db, { actId: a.id })).rejects.toEqual(notPermitted);
	});
});
