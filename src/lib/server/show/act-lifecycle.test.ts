import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	createCategory,
	getResults,
	listRunningOrder,
	moveAct,
	setRegistrationOpen,
	submitScorecard,
	type ActMove,
	type Actor
} from '#lib/server/show/index.ts';
import { scorecards } from '#lib/server/db/schema.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anActInState,
	anAdmin,
	anAnonymousVisitor,
	actNow
} from '../../../test/factories.ts';

type Status = 'registered' | 'checked_in' | 'performed' | 'withdrawn';

beforeEach(async () => {
	await setRegistrationOpen(await anAdmin(), db, true);
});

/** Each move, the states it works from (to what status), and who may make it. */
const legalMoves: {
	move: ActMove;
	from: Status;
	to: Status;
	actors: ('staff' | 'admin')[];
}[] = [
	{ move: 'checkIn', from: 'registered', to: 'checked_in', actors: ['staff', 'admin'] },
	{ move: 'undoCheckIn', from: 'checked_in', to: 'registered', actors: ['staff', 'admin'] },
	{ move: 'sendToBack', from: 'checked_in', to: 'checked_in', actors: ['staff', 'admin'] },
	{ move: 'markPerformed', from: 'checked_in', to: 'performed', actors: ['staff', 'admin'] },
	{ move: 'undoPerformed', from: 'performed', to: 'checked_in', actors: ['staff', 'admin'] },
	{ move: 'withdraw', from: 'registered', to: 'withdrawn', actors: ['admin'] },
	{ move: 'withdraw', from: 'checked_in', to: 'withdrawn', actors: ['admin'] },
	{ move: 'withdraw', from: 'performed', to: 'withdrawn', actors: ['admin'] },
	{ move: 'restore', from: 'withdrawn', to: 'registered', actors: ['admin'] }
];

const makeActor = (kind: 'staff' | 'admin') => (kind === 'staff' ? aStaffMember() : anAdmin());

describe('moveAct', () => {
	for (const { move, from, to, actors } of legalMoves) {
		for (const kind of actors) {
			it(`lets ${kind} ${move} an Act that is ${from}`, async () => {
				const { act } = await anActInState(from);

				await moveAct(await makeActor(kind), db, act.id, move);
				const moved = await actNow(act.id);

				expect(moved.id).toBe(act.id);
				expect(moved.status).toBe(to);
				expect(moved.performers).toEqual([]);
			});
		}
	}

	it('refuses actors who may not make the move', async () => {
		const others: Actor[] = [
			await aJudge(),
			await aUserWithNoRole(),
			anAnonymousVisitor(),
			await aStaffMember()
		];
		for (const { move, from, actors } of legalMoves) {
			const { act } = await anActInState(from);
			for (const actor of others) {
				const staffMayMove =
					actors.includes('staff') && actor.kind === 'user' && actor.role === 'staff';
				if (staffMayMove) continue;
				await expect(
					moveAct(actor, db, act.id, move),
					`${move} as ${actor.kind}`
				).rejects.toMatchObject({
					code: 'not_permitted'
				});
			}
		}
	});

	it('refuses a move from a state it does not apply to, with its own message', async () => {
		const statuses: Status[] = ['registered', 'checked_in', 'performed', 'withdrawn'];
		const admin = await anAdmin();
		const messages: Record<ActMove, string> = {
			checkIn: 'This Act cannot be checked in.',
			undoCheckIn: 'This Act is not Checked In.',
			sendToBack: 'This Act is not in the Running Order.',
			markPerformed: 'This Act is not in the Running Order.',
			undoPerformed: 'This Act has not performed.',
			withdraw: '',
			restore: 'This Act is not Withdrawn.'
		};
		for (const move of Object.keys(messages) as ActMove[]) {
			if (move === 'withdraw') continue;
			for (const status of statuses) {
				if (legalMoves.some((l) => l.move === move && l.from === status)) continue;
				const { act } = await anActInState(status);
				await expect(
					moveAct(admin, db, act.id, move),
					`${move} from ${status}`
				).rejects.toMatchObject({
					code: 'invalid_act_state',
					message: messages[move]
				});
			}
		}
	});

	it('refuses a move on an Act that does not exist', async () => {
		await expect(
			moveAct(await aStaffMember(), db, '00000000-0000-0000-0000-000000000000', 'checkIn')
		).rejects.toMatchObject({ code: 'invalid_act_state' });
	});

	it('lets the owner withdraw a Registered Act only', async () => {
		const owner = await aUserWithNoRole();
		const { act } = await anActInState('registered', { owner });
		await moveAct(owner, db, act.id, 'withdraw');
		expect((await actNow(act.id)).status).toBe('withdrawn');

		const { act: checkedIn, owner: other } = await anActInState('checked_in');
		await expect(moveAct(other, db, checkedIn.id, 'withdraw')).rejects.toMatchObject({
			code: 'act_locked'
		});
	});

	it('returns a Withdrawn Act unchanged when it is withdrawn again', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('registered');
		await moveAct(admin, db, act.id, 'withdraw', {
			now: new Date('2026-11-01T10:00:00Z')
		});
		const first = await actNow(act.id);

		await moveAct(admin, db, act.id, 'withdraw');
		const again = await actNow(act.id);

		expect(again.withdrawnAt).toEqual(first.withdrawnAt);
	});

	it('uses the given time for every timestamp the move sets', async () => {
		const staff = await aStaffMember();
		const { act } = await anActInState('registered');
		const now = new Date('2026-11-01T10:00:00Z');

		await moveAct(staff, db, act.id, 'checkIn', { now });
		const checkedIn = await actNow(act.id);
		expect([checkedIn.checkedInAt, checkedIn.queuedAt]).toEqual([now, now]);

		const later = new Date('2026-11-01T11:00:00Z');
		await moveAct(staff, db, act.id, 'markPerformed', { now: later });
		const performed = await actNow(act.id);
		expect(performed.performedAt).toEqual(later);
		expect(performed.queuedAt).toEqual(now);
	});

	it('restores an Act to Registered, clearing its times and keeping its Stage Number', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('checked_in');
		await moveAct(admin, db, act.id, 'withdraw');
		const withdrawn = await actNow(act.id);
		expect(withdrawn.checkedInAt).not.toBeNull();

		await moveAct(admin, db, act.id, 'restore');
		const restored = await actNow(act.id);

		expect(restored).toMatchObject({
			status: 'registered',
			stageNumber: act.stageNumber,
			withdrawnAt: null,
			checkedInAt: null,
			queuedAt: null,
			performedAt: null
		});
	});

	it('restores a once-Performed Act to Performed, keeping its times', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('performed');
		await moveAct(admin, db, act.id, 'withdraw');
		const withdrawn = await actNow(act.id);

		await moveAct(admin, db, act.id, 'restore');
		const restored = await actNow(act.id);

		expect(restored).toMatchObject({
			status: 'performed',
			stageNumber: act.stageNumber,
			withdrawnAt: null,
			checkedInAt: withdrawn.checkedInAt,
			queuedAt: withdrawn.queuedAt,
			performedAt: withdrawn.performedAt
		});
		expect(restored.performedAt).not.toBeNull();
	});

	it('refuses to restore a once-Performed Act when the account has another active Act', async () => {
		const admin = await anAdmin();
		const owner = await aUserWithNoRole();
		const { act } = await anActInState('performed', { owner });
		await moveAct(admin, db, act.id, 'withdraw');
		await anActInState('registered', { owner });

		await expect(moveAct(admin, db, act.id, 'restore')).rejects.toMatchObject({
			code: 'already_has_act'
		});
	});

	it('keeps a restored once-Checked-In Act out of the Running Order', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('checked_in');
		await moveAct(admin, db, act.id, 'withdraw');

		await moveAct(admin, db, act.id, 'restore');
		const restored = await actNow(act.id);

		expect(restored.status).toBe('registered');
		expect((await listRunningOrder(admin, db)).map((e) => e.id)).not.toContain(act.id);
	});

	it('refuses to restore an Act when the account has another active Act', async () => {
		const admin = await anAdmin();
		const owner = await aUserWithNoRole();
		const { act } = await anActInState('withdrawn', { owner });
		await anActInState('registered', { owner });

		await expect(moveAct(admin, db, act.id, 'restore')).rejects.toMatchObject({
			code: 'already_has_act'
		});
	});

	it('returns an Act to its previous Running Order position when performed is undone', async () => {
		const staff = await aStaffMember();
		const first = (await anActInState('registered')).act;
		const second = (await anActInState('registered')).act;
		await moveAct(staff, db, first.id, 'checkIn', { now: new Date('2026-11-01T10:00:00Z') });
		await moveAct(staff, db, second.id, 'checkIn', { now: new Date('2026-11-01T10:05:00Z') });
		await moveAct(staff, db, first.id, 'markPerformed');

		await moveAct(staff, db, first.id, 'undoPerformed');

		const order = await listRunningOrder(staff, db);
		expect(order.map((e) => e.id)).toEqual([first.id, second.id]);
	});
});

describe('moveAct with Scorecards', () => {
	async function scored(status: 'checked_in' | 'performed', at?: Date) {
		const made = await anActInState(status, { at });
		const { id: categoryId } = await createCategory(await anAdmin(), db, {
			name: `Category ${crypto.randomUUID()}`,
			maximum: 10,
			bonus: false
		});
		await submitScorecard(await aJudge(), db, {
			actId: made.act.id,
			scores: [{ categoryId, score: 5 }]
		});
		return made.act;
	}
	const scorecardCount = async (actId: string) =>
		(await db.select().from(scorecards).where(eq(scorecards.actId, actId))).length;

	it('reports on the Running Order whether each Act has a Scorecard', async () => {
		const staff = await aStaffMember();
		const scoredAct = await scored('checked_in', new Date('2026-11-01T10:00:00Z'));
		const unscoredAct = (await anActInState('checked_in', { at: new Date('2026-11-01T11:00:00Z') }))
			.act;

		const order = await listRunningOrder(staff, db);

		expect(order.map((e) => [e.id, e.hasScorecard])).toEqual([
			[scoredAct.id, true],
			[unscoredAct.id, false]
		]);
	});

	for (const move of ['undoCheckIn', 'sendToBack'] as const) {
		it(`refuses ${move} for a scored Act and allows it when unscored`, async () => {
			const staff = await aStaffMember();
			const act = await scored('checked_in');
			await expect(moveAct(staff, db, act.id, move)).rejects.toMatchObject({
				code: 'invalid_act_state',
				message: expect.stringMatching(/already been scored/)
			});
			const unscoredAct = (await anActInState('checked_in')).act;
			await moveAct(staff, db, unscoredAct.id, move);
			expect((await actNow(unscoredAct.id)).status).toBe(
				move === 'undoCheckIn' ? 'registered' : 'checked_in'
			);
			expect(await scorecardCount(act.id)).toBe(1);
		});
	}

	it('refuses undo Performed while the On Stage Act is scored, and allows it otherwise', async () => {
		const staff = await aStaffMember();
		const performed = (await anActInState('performed')).act;
		const onStage = await scored('checked_in', new Date('2026-11-01T10:00:00Z'));
		await expect(moveAct(staff, db, performed.id, 'undoPerformed')).rejects.toMatchObject({
			code: 'invalid_act_state',
			message: expect.stringMatching(/mark the On Stage Act Performed first/)
		});

		await moveAct(staff, db, onStage.id, 'markPerformed');
		await moveAct(staff, db, performed.id, 'undoPerformed');
		expect((await actNow(performed.id)).status).toBe('checked_in');
	});

	it('allows undo Performed when the On Stage Act is not scored', async () => {
		const staff = await aStaffMember();
		const performed = (await anActInState('performed')).act;
		await anActInState('checked_in');
		await moveAct(staff, db, performed.id, 'undoPerformed');
		expect((await actNow(performed.id)).status).toBe('checked_in');
	});

	it('refuses withdrawing a scored Act that has not Performed', async () => {
		const admin = await anAdmin();
		const act = await scored('checked_in');
		await expect(moveAct(admin, db, act.id, 'withdraw')).rejects.toMatchObject({
			code: 'invalid_act_state',
			message: expect.stringMatching(/Performed first/)
		});
		const unscoredAct = (await anActInState('checked_in')).act;
		await moveAct(admin, db, unscoredAct.id, 'withdraw');
		expect((await actNow(unscoredAct.id)).status).toBe('withdrawn');
	});

	it('withdraws a scored Performed Act out of Results, keeping its Scorecards', async () => {
		const admin = await anAdmin();
		const act = await scored('performed');
		const ids = async () => (await getResults(admin, db)).rows.map((r) => r.id);
		expect(await ids()).toContain(act.id);

		await moveAct(admin, db, act.id, 'withdraw');

		expect(await ids()).not.toContain(act.id);
		expect(await scorecardCount(act.id)).toBe(1);
	});
});
