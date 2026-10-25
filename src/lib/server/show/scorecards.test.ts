import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { acts, performers, scorecards, scorecardScores } from '#lib/server/db/schema.ts';
import {
	createCategory,
	listJudgingPanel,
	listScorableActs,
	listScoringCategories,
	submitScorecard
} from '#lib/server/show/index.ts';
import { lockActLifecycle } from './act-lifecycle.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anActInState,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);

async function aCategory(options: { maximum?: number; bonus?: boolean } = {}) {
	const { id } = await createCategory(await anAdmin(), db, {
		name: `Category ${crypto.randomUUID()}`,
		maximum: options.maximum ?? 10,
		bonus: options.bonus ?? false
	});
	return id;
}

const stageNumbers = (list: { stageNumber: number }[]) => list.map((a) => a.stageNumber);

describe("a Judge's list of Acts to score", () => {
	it('lists the On Stage Act first, then Performed Acts by most recent performance', async () => {
		const judge = await aJudge();
		const oldest = await anActInState('performed', { at: minutesAgo(30) });
		const newest = await anActInState('performed', { at: minutesAgo(5) });
		const onStage = await anActInState('checked_in', { at: minutesAgo(40) });
		await anActInState('checked_in', { at: minutesAgo(1) });
		await anActInState('registered');

		const acts = await listScorableActs(judge, db);

		expect(stageNumbers(acts)).toEqual(stageNumbers([onStage.act, newest.act, oldest.act]));
		expect(acts.map((a) => a.onStage)).toEqual([true, false, false]);
	});

	it('carries the description and Performer names', async () => {
		const judge = await aJudge();
		const { act } = await anActInState('checked_in');
		await db.update(acts).set({ description: 'A juggling duo' }).where(eq(acts.id, act.id));
		await db
			.insert(performers)
			.values({ actId: act.id, position: 1, firstName: 'Pat', lastName: 'Pal' });

		const [listed] = await listScorableActs(judge, db);

		expect(listed).toMatchObject({
			description: 'A juggling duo',
			performers: [{ firstName: 'Pat', lastName: 'Pal' }]
		});
	});
});

async function storedScores(scorecardId: string) {
	const rows = await db
		.select()
		.from(scorecardScores)
		.where(eq(scorecardScores.scorecardId, scorecardId));
	return Object.fromEntries(rows.map((r) => [r.categoryId, r.score]));
}

describe('submitting a Scorecard', () => {
	it('stores the scores for the Judge, entered by the Judge, and returns the Scorecard Total', async () => {
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory({ maximum: 10 });
		const flair = await aCategory({ maximum: 5 });

		const result = await submitScorecard(judge, db, {
			actId: act.id,
			scores: [
				{ categoryId: skill, score: 7 },
				{ categoryId: flair, score: 4 }
			]
		});

		expect(result.total).toBe(11);
		const [card] = await db.select().from(scorecards).where(eq(scorecards.id, result.id));
		expect(card).toMatchObject({
			actId: act.id,
			judgeId: judge.userId,
			enteredById: judge.userId,
			lastEditedById: null,
			lastEditedAt: null
		});
		expect(await storedScores(result.id)).toEqual({ [skill]: 7, [flair]: 4 });
	});

	it('takes the Act off the Judge list but not other Judges lists', async () => {
		const judge = await aJudge();
		const other = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory();

		await submitScorecard(judge, db, { actId: act.id, scores: [{ categoryId: skill, score: 3 }] });

		expect(await listScorableActs(judge, db)).toEqual([]);
		expect(stageNumbers(await listScorableActs(other, db))).toEqual([act.stageNumber]);
	});

	it('does not move the On Stage slot on to the next Act once the On Stage Act is scored', async () => {
		const judge = await aJudge();
		const onStage = await anActInState('checked_in', { at: minutesAgo(10) });
		await anActInState('checked_in', { at: minutesAgo(1) });
		const skill = await aCategory();

		await submitScorecard(judge, db, {
			actId: onStage.act.id,
			scores: [{ categoryId: skill, score: 3 }]
		});

		expect(await listScorableActs(judge, db)).toEqual([]);
	});
});
describe('which Acts can be scored', () => {
	it('lists no Withdrawn or Registered Acts', async () => {
		const judge = await aJudge();
		await anActInState('withdrawn');
		await anActInState('registered');

		expect(await listScorableActs(judge, db)).toEqual([]);
	});

	it.each(['registered', 'withdrawn'] as const)('rejects a %s Act', async (status) => {
		const judge = await aJudge();
		const { act } = await anActInState(status);
		const skill = await aCategory();

		await expect(
			submitScorecard(judge, db, { actId: act.id, scores: [{ categoryId: skill, score: 3 }] })
		).rejects.toMatchObject({ code: 'invalid_act_state' });
	});

	it('rejects a checked-in Act that is not On Stage', async () => {
		const judge = await aJudge();
		await anActInState('checked_in', { at: minutesAgo(10) });
		const waiting = await anActInState('checked_in', { at: minutesAgo(1) });
		const skill = await aCategory();

		await expect(
			submitScorecard(judge, db, {
				actId: waiting.act.id,
				scores: [{ categoryId: skill, score: 3 }]
			})
		).rejects.toMatchObject({ code: 'invalid_act_state' });
	});

	it('rejects an Act that does not exist', async () => {
		const judge = await aJudge();
		const skill = await aCategory();

		await expect(
			submitScorecard(judge, db, {
				actId: crypto.randomUUID(),
				scores: [{ categoryId: skill, score: 3 }]
			})
		).rejects.toMatchObject({ code: 'invalid_act_state' });
	});

	it('lets a Judge score their own Act like any other', async () => {
		const judge = await aJudge();
		const { act } = await anActInState('performed', { owner: judge });
		const skill = await aCategory();

		await submitScorecard(judge, db, { actId: act.id, scores: [{ categoryId: skill, score: 3 }] });

		expect(await listScorableActs(judge, db)).toEqual([]);
	});
});

describe('one Scorecard per Judge per Act', () => {
	it('rejects a second Scorecard from the same Judge and keeps the first', async () => {
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory();
		const first = await submitScorecard(judge, db, {
			actId: act.id,
			scores: [{ categoryId: skill, score: 3 }]
		});

		await expect(
			submitScorecard(judge, db, { actId: act.id, scores: [{ categoryId: skill, score: 9 }] })
		).rejects.toMatchObject({
			code: 'duplicate_scorecard',
			message: 'This Judge already has a Scorecard for this Act.'
		});

		expect(await storedScores(first.id)).toEqual({ [skill]: 3 });
	});

	it('lets different Judges each score the same Act', async () => {
		const { act } = await anActInState('performed');
		const skill = await aCategory();

		for (const judge of [await aJudge(), await aJudge()]) {
			await submitScorecard(judge, db, {
				actId: act.id,
				scores: [{ categoryId: skill, score: 3 }]
			});
		}

		expect(await db.select().from(scorecards).where(eq(scorecards.actId, act.id))).toHaveLength(2);
	});
});
describe('scoring the Categories', () => {
	it('stores a blank Bonus Category as 0, whether left out or sent blank', async () => {
		const skill = await aCategory();
		const bonus = await aCategory({ maximum: 5, bonus: true });

		const left = await submitScorecard(await aJudge(), db, {
			actId: (await anActInState('performed')).act.id,
			scores: [{ categoryId: skill, score: 6 }]
		});
		const blank = await submitScorecard(await aJudge(), db, {
			actId: (await anActInState('performed')).act.id,
			scores: [
				{ categoryId: skill, score: 6 },
				{ categoryId: bonus, score: null }
			]
		});

		for (const card of [left, blank]) {
			expect(card.total).toBe(6);
			expect(await storedScores(card.id)).toEqual({ [skill]: 6, [bonus]: 0 });
		}
	});

	it('accepts 0 and the maximum', async () => {
		const skill = await aCategory({ maximum: 10 });
		const flair = await aCategory({ maximum: 5 });

		const card = await submitScorecard(await aJudge(), db, {
			actId: (await anActInState('performed')).act.id,
			scores: [
				{ categoryId: skill, score: 0 },
				{ categoryId: flair, score: 5 }
			]
		});

		expect(card.total).toBe(5);
	});

	async function rejected(scores: (cats: { skill: number; flair: number }) => unknown[]) {
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory({ maximum: 10 });
		const flair = await aCategory({ maximum: 5 });

		await expect(
			submitScorecard(judge, db, {
				actId: act.id,
				scores: scores({ skill, flair }) as { categoryId: number; score: number | null }[]
			})
		).rejects.toMatchObject({ code: 'validation_failure' });

		expect(stageNumbers(await listScorableActs(judge, db))).toEqual([act.stageNumber]);
	}

	it('rejects a Scorecard missing a required Category', () =>
		rejected(({ skill }) => [{ categoryId: skill, score: 5 }]));

	it('rejects a blank score for a required Category', () =>
		rejected(({ skill, flair }) => [
			{ categoryId: skill, score: 5 },
			{ categoryId: flair, score: null }
		]));

	it('rejects a negative score', () =>
		rejected(({ skill, flair }) => [
			{ categoryId: skill, score: -1 },
			{ categoryId: flair, score: 1 }
		]));

	it('rejects a score above the Category maximum', () =>
		rejected(({ skill, flair }) => [
			{ categoryId: skill, score: 5 },
			{ categoryId: flair, score: 6 }
		]));

	it('rejects a score that is not a whole number', () =>
		rejected(({ skill, flair }) => [
			{ categoryId: skill, score: 5.5 },
			{ categoryId: flair, score: 1 }
		]));

	it('rejects a Category that does not exist', () =>
		rejected(({ skill, flair }) => [
			{ categoryId: skill, score: 5 },
			{ categoryId: flair, score: 1 },
			{ categoryId: 999_999, score: 1 }
		]));

	it('rejects the same Category scored twice', () =>
		rejected(({ skill, flair }) => [
			{ categoryId: skill, score: 5 },
			{ categoryId: skill, score: 5 },
			{ categoryId: flair, score: 1 }
		]));
});
describe('the Categories a Judge scores', () => {
	it('lists them in order for anyone who can use Judging', async () => {
		const first = await aCategory({ maximum: 10 });
		const second = await aCategory({ maximum: 5, bonus: true });

		for (const actor of [await aJudge(), await anAdmin()]) {
			expect(await listScoringCategories(actor, db)).toEqual([
				{ id: first, name: expect.any(String), maximum: 10, bonus: false },
				{ id: second, name: expect.any(String), maximum: 5, bonus: true }
			]);
		}
	});

	it('rejects a Scorecard when there are no Categories', async () => {
		const { act } = await anActInState('performed');

		await expect(
			submitScorecard(await aJudge(), db, { actId: act.id, scores: [] })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});
});

describe('who can use Judging', () => {
	const others = [
		['staff member', aStaffMember],
		['account with no role', aUserWithNoRole],
		['anonymous visitor', async () => anAnonymousVisitor()]
	] as const;

	it.each(others)('does not let an %s list or submit', async (_name, make) => {
		const actor = await make();
		const { act } = await anActInState('performed');
		const skill = await aCategory();

		await expect(listScorableActs(actor, db)).rejects.toMatchObject({ code: 'not_permitted' });
		await expect(listScoringCategories(actor, db)).rejects.toMatchObject({
			code: 'not_permitted'
		});
		await expect(
			submitScorecard(actor, db, { actId: act.id, scores: [{ categoryId: skill, score: 3 }] })
		).rejects.toMatchObject({ code: 'not_permitted' });
	});

	it('lets an Admin open Judging, but only once they choose a Judge to score for', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('performed');
		const skill = await aCategory();

		expect(await listScoringCategories(admin, db)).toHaveLength(1);
		await expect(listScorableActs(admin, db)).rejects.toMatchObject({
			code: 'validation_failure'
		});
		await expect(
			submitScorecard(admin, db, { actId: act.id, scores: [{ categoryId: skill, score: 3 }] })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});
});

describe('Scoring on Behalf', () => {
	it('stores the Scorecard for the chosen Judge, entered by the Admin, and takes the Act off that Judge list', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory();

		const { id, total } = await submitScorecard(admin, db, {
			actId: act.id,
			judgeId: judge.userId,
			scores: [{ categoryId: skill, score: 7 }]
		});

		const [card] = await db.select().from(scorecards).where(eq(scorecards.id, id));
		expect(card).toMatchObject({ judgeId: judge.userId, enteredById: admin.userId });
		expect(total).toBe(7);
		expect(await listScorableActs(judge, db)).toEqual([]);
	});

	it('rejects an Admin submitting without a Judge, or as themselves', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('performed');
		const skill = await aCategory();
		const scores = [{ categoryId: skill, score: 3 }];

		await expect(submitScorecard(admin, db, { actId: act.id, scores })).rejects.toMatchObject({
			code: 'validation_failure'
		});
		await expect(
			submitScorecard(admin, db, { actId: act.id, judgeId: admin.userId, scores })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});

	it('rejects a target account that is not a Judge, or does not exist', async () => {
		const admin = await anAdmin();
		const { act } = await anActInState('performed');
		const skill = await aCategory();
		const scores = [{ categoryId: skill, score: 3 }];

		for (const judgeId of [(await aStaffMember()).userId, crypto.randomUUID()]) {
			await expect(
				submitScorecard(admin, db, { actId: act.id, judgeId, scores })
			).rejects.toMatchObject({ code: 'validation_failure' });
		}
		expect(await db.select().from(scorecards).where(eq(scorecards.actId, act.id))).toEqual([]);
	});

	it("does not let a Judge submit on another Judge's behalf", async () => {
		const judge = await aJudge();
		const other = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory();

		await expect(
			submitScorecard(judge, db, {
				actId: act.id,
				judgeId: other.userId,
				scores: [{ categoryId: skill, score: 3 }]
			})
		).rejects.toMatchObject({ code: 'not_permitted' });
	});

	it('rejects a duplicate for the same Judge and Act, whoever enters it', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory();
		const scores = [{ categoryId: skill, score: 3 }];
		await submitScorecard(judge, db, { actId: act.id, scores });

		await expect(
			submitScorecard(admin, db, { actId: act.id, judgeId: judge.userId, scores })
		).rejects.toMatchObject({ code: 'duplicate_scorecard' });
	});
});

describe('the Admin Scoring for picker', () => {
	it('computes the Acts still to score from the chosen Judge point of view', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const other = await aJudge();
		const { act: scored } = await anActInState('performed', { at: minutesAgo(10) });
		const { act: open } = await anActInState('performed', { at: minutesAgo(5) });
		const skill = await aCategory();
		await submitScorecard(judge, db, {
			actId: scored.id,
			scores: [{ categoryId: skill, score: 3 }]
		});

		const forJudge = await listScorableActs(admin, db, { judgeId: judge.userId });
		const forOther = await listScorableActs(admin, db, { judgeId: other.userId });

		expect(stageNumbers(forJudge)).toEqual([open.stageNumber]);
		expect(stageNumbers(forOther)).toEqual([open.stageNumber, scored.stageNumber]);
	});

	it('rejects a chosen account that is not a Judge, and a Judge choosing someone else', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const staff = await aStaffMember();

		await expect(listScorableActs(admin, db, { judgeId: staff.userId })).rejects.toMatchObject({
			code: 'validation_failure'
		});
		await expect(
			listScorableActs(judge, db, { judgeId: (await aJudge()).userId })
		).rejects.toMatchObject({ code: 'not_permitted' });
	});

	it('lists the Judging Panel for Admins only', async () => {
		const judge = await aJudge();
		const staff = await aStaffMember();

		const panel = await listJudgingPanel(await anAdmin(), db);

		expect(panel.map((j) => j.id)).toContain(judge.userId);
		expect(panel.map((j) => j.id)).not.toContain(staff.userId);
		await expect(listJudgingPanel(judge, db)).rejects.toMatchObject({ code: 'not_permitted' });
	});
});
// --- end ---

describe('Scorecards are serialised with Act moves', () => {
	it('makes a Scorecard wait for a move in progress, then refuses an Act the move demoted', async () => {
		const judge = await aJudge();
		const skill = await aCategory();
		const onStage = await anActInState('checked_in', { at: minutesAgo(10) });
		await anActInState('checked_in', { at: minutesAgo(1) });

		let scoring: Promise<unknown> | undefined;
		let settled = false;
		await db.transaction(async (tx) => {
			// A Send to Back that is mid-flight: lock taken, Act re-queued, not yet committed.
			await lockActLifecycle(tx);
			scoring = submitScorecard(judge, db, {
				actId: onStage.act.id,
				scores: [{ categoryId: skill, score: 3 }]
			}).finally(() => (settled = true));
			scoring.catch(() => {});
			await new Promise((resolve) => setTimeout(resolve, 300));
			expect(settled).toBe(false);
			await tx.update(acts).set({ queuedAt: new Date() }).where(eq(acts.id, onStage.act.id));
		});

		await expect(scoring).rejects.toMatchObject({ code: 'invalid_act_state' });
		expect(await db.select().from(scorecards).where(eq(scorecards.actId, onStage.act.id))).toEqual(
			[]
		);
	});
});
