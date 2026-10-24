import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	checkIn,
	DomainError,
	listRunningOrder,
	registerAct,
	searchCheckIn,
	setRegistrationOpen,
	undoCheckIn,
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

async function searchStageNumbers(actor: Actor, query = '') {
	return (await searchCheckIn(actor, db, { query })).map((a) => a.stageNumber);
}

describe('the check-in list', () => {
	it('lists every Act not yet Checked In by Stage Number, leaving out Withdrawn ones', async () => {
		const staff = await aStaffMember();
		const first = await anAct();
		const second = await anAct();
		const third = await anAct();
		const fourth = await anAct();
		await checkIn(staff, db, { actId: second.id });
		await db.update(acts).set({ status: 'withdrawn' }).where(eq(acts.id, third.id));

		expect(await searchStageNumbers(staff)).toEqual([first.stageNumber, fourth.stageNumber]);
	});

	it('matches Stage Number as typed', async () => {
		const staff = await aStaffMember();
		const created = [];
		for (let i = 0; i < 12; i++) {
			created.push(await anAct({ firstName: 'Act' + 'abcdefghijkl'[i], lastName: 'Zed' }));
		}

		expect(await searchStageNumbers(staff, String(created[1].stageNumber))).toEqual([
			created[1].stageNumber
		]);
		expect(await searchStageNumbers(staff, '1')).toEqual(
			created.filter((a) => String(a.stageNumber).startsWith('1')).map((a) => a.stageNumber)
		);
	});

	it('matches the Lead Performer name, in any case and across first and last name', async () => {
		const staff = await aStaffMember();
		const jamie = await anAct({ firstName: 'Jamie', lastName: 'Rivera' });
		await anAct({ firstName: 'Other', lastName: 'Person' });

		expect(await searchStageNumbers(staff, 'jam')).toEqual([jamie.stageNumber]);
		expect(await searchStageNumbers(staff, 'jamie RIV')).toEqual([jamie.stageNumber]);
	});

	it('matches Performer names', async () => {
		const staff = await aStaffMember();
		const act = await anAct({ performers: [{ firstName: 'Ava', lastName: 'Chen' }] });
		await anAct();

		expect(await searchStageNumbers(staff, 'chen')).toEqual([act.stageNumber]);
	});

	it('matches the unit number', async () => {
		const staff = await aStaffMember();
		const act = await anAct({ unitNumber: '9876' });
		await anAct({ unitNumber: '224' });

		expect(await searchStageNumbers(staff, '9876')).toEqual([act.stageNumber]);
	});

	it('treats search text literally', async () => {
		const staff = await aStaffMember();
		await anAct();

		expect(await searchStageNumbers(staff, '%')).toEqual([]);
	});
});

describe('checking in', () => {
	it('marks the Act Checked In and queues it, stamping both times', async () => {
		const staff = await aStaffMember();
		const act = await anAct();
		const before = Date.now();

		const result = await checkIn(staff, db, { actId: act.id });

		expect(result).toMatchObject({ status: 'checked_in' });
		expect(result.checkedInAt!.getTime()).toBeGreaterThanOrEqual(before - 1000);
		expect(result.queuedAt).toEqual(result.checkedInAt);
		expect(await searchStageNumbers(staff)).toEqual([]);
	});

	it('cannot check in an Act that is already Checked In', async () => {
		const staff = await aStaffMember();
		const act = await anAct();
		await checkIn(staff, db, { actId: act.id });

		await expect(checkIn(staff, db, { actId: act.id })).rejects.toMatchObject({
			code: 'invalid_act_state'
		});
	});

	it('cannot check in a Withdrawn Act', async () => {
		const staff = await aStaffMember();
		const act = await anAct();
		await db.update(acts).set({ status: 'withdrawn' }).where(eq(acts.id, act.id));

		await expect(checkIn(staff, db, { actId: act.id })).rejects.toMatchObject({
			code: 'invalid_act_state'
		});
	});

	it('cannot check in an Act that does not exist', async () => {
		await expect(
			checkIn(await aStaffMember(), db, { actId: crypto.randomUUID() })
		).rejects.toMatchObject({ code: 'invalid_act_state' });
	});
});

describe('undoing a check-in', () => {
	it('returns the Act to Registered and clears both times', async () => {
		const staff = await aStaffMember();
		const act = await anAct();
		await checkIn(staff, db, { actId: act.id });

		const result = await undoCheckIn(staff, db, { actId: act.id });

		expect(result).toMatchObject({ status: 'registered', checkedInAt: null, queuedAt: null });
		expect(await searchStageNumbers(staff)).toEqual([act.stageNumber]);
		expect(await listRunningOrder(staff, db)).toEqual([]);
	});

	it('only applies to a Checked In Act', async () => {
		const staff = await aStaffMember();
		const act = await anAct();

		await expect(undoCheckIn(staff, db, { actId: act.id })).rejects.toMatchObject({
			code: 'invalid_act_state'
		});
	});
});

describe('the Running Order', () => {
	it('lists Checked In Acts in check-in order, with positions; On Stage is first', async () => {
		const staff = await aStaffMember();
		const a = await anAct();
		const b = await anAct();
		const c = await anAct();
		await checkIn(staff, db, { actId: c.id });
		await checkIn(staff, db, { actId: a.id });
		await checkIn(staff, db, { actId: b.id });

		const order = await listRunningOrder(staff, db);

		expect(order.map((e) => [e.position, e.stageNumber])).toEqual([
			[1, c.stageNumber],
			[2, a.stageNumber],
			[3, b.stageNumber]
		]);
		expect(order[0].checkedInAt).toBeInstanceOf(Date);
	});

	it('breaks a tie on queued time by Stage Number', async () => {
		const staff = await aStaffMember();
		const a = await anAct();
		const b = await anAct();
		const tie = new Date('2026-12-01T18:00:00Z');
		for (const act of [b, a]) {
			await db
				.update(acts)
				.set({ status: 'checked_in', checkedInAt: tie, queuedAt: tie })
				.where(eq(acts.id, act.id));
		}

		expect((await listRunningOrder(staff, db)).map((e) => e.stageNumber)).toEqual([
			a.stageNumber,
			b.stageNumber
		]);
	});

	it('leaves out Performed Acts', async () => {
		const staff = await aStaffMember();
		const a = await anAct();
		await checkIn(staff, db, { actId: a.id });
		await db.update(acts).set({ status: 'performed' }).where(eq(acts.id, a.id));

		expect(await listRunningOrder(staff, db)).toEqual([]);
	});
});

describe('who can use the check-in desk', () => {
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
		const act = await anAct();

		expect(await searchCheckIn(actor, db, { query: '' })).toHaveLength(1);
		await checkIn(actor, db, { actId: act.id });
		expect(await listRunningOrder(actor, db)).toHaveLength(1);
		await undoCheckIn(actor, db, { actId: act.id });
		expect(await listRunningOrder(actor, db)).toHaveLength(0);
	});

	it.each(denied)('refuses %s every operation', async (_name, make) => {
		const actor = await make();
		const act = await anAct();
		const notPermitted = expect.objectContaining({ code: 'not_permitted' });

		await expect(searchCheckIn(actor, db, { query: '' })).rejects.toEqual(notPermitted);
		await expect(checkIn(actor, db, { actId: act.id })).rejects.toEqual(notPermitted);
		await expect(undoCheckIn(actor, db, { actId: act.id })).rejects.toEqual(notPermitted);
		await expect(listRunningOrder(actor, db)).rejects.toEqual(notPermitted);
		await expect(listRunningOrder(actor, db)).rejects.toBeInstanceOf(DomainError);
	});
});
