import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { acts, performers, scorecards, scorecardScores } from '#lib/server/db/schema.ts';
import {
	createCategory,
	deleteScorecard,
	editScorecard,
	listCategories,
	listJudgingPanel,
	listMyScorecards,
	listScorableActs,
	listScorecardsForAct,
	listScoringCategories,
	moveAct,
	setUserRole,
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

async function aCategory(options: { name?: string; maximum?: number; bonus?: boolean } = {}) {
	const { id } = await createCategory(await anAdmin(), db, {
		name: options.name ?? `Category ${crypto.randomUUID()}`,
		maximum: options.maximum ?? 10,
		bonus: options.bonus ?? false
	});
	return id;
}

const stageNumbers = (list: { stageNumber: number }[]) => list.map((a) => a.stageNumber);

describe("a Judge's list of Acts to score", () => {
	it('lists the Just Performed Act, then the On Stage Act, then older Performed Acts, each with its status', async () => {
		const judge = await aJudge();
		const oldest = await anActInState('performed', { at: minutesAgo(30) });
		const older = await anActInState('performed', { at: minutesAgo(20) });
		const justPerformed = await anActInState('performed', { at: minutesAgo(5) });
		const onStage = await anActInState('checked_in', { at: minutesAgo(40) });
		await anActInState('checked_in', { at: minutesAgo(1) });
		await anActInState('registered');

		const { acts } = await listScorableActs(judge, db);

		expect(stageNumbers(acts)).toEqual(
			stageNumbers([justPerformed.act, onStage.act, older.act, oldest.act])
		);
		expect(acts.map((a) => a.status)).toEqual([
			'justPerformed',
			'onStage',
			'performed',
			'performed'
		]);
	});

	it('breaks a tie for Just Performed by the higher Stage Number', async () => {
		const judge = await aJudge();
		const at = minutesAgo(5);
		const first = await anActInState('performed', { at });
		const second = await anActInState('performed', { at });

		const { acts } = await listScorableActs(judge, db);

		expect(acts.map((a) => [a.id, a.status])).toEqual([
			[second.act.id, 'justPerformed'],
			[first.act.id, 'performed']
		]);
	});

	describe('the default Act', () => {
		it('is the Just Performed Act when the Judge has not scored it', async () => {
			const judge = await aJudge();
			const justPerformed = await anActInState('performed', { at: minutesAgo(5) });
			await anActInState('checked_in', { at: minutesAgo(10) });

			expect((await listScorableActs(judge, db)).defaultActId).toBe(justPerformed.act.id);
		});

		it('is the On Stage Act when only that is unscored', async () => {
			const judge = await aJudge();
			const justPerformed = await anActInState('performed', { at: minutesAgo(5) });
			const onStage = await anActInState('checked_in', { at: minutesAgo(10) });
			const skill = await aCategory();
			await submitScorecard(judge, db, {
				actId: justPerformed.act.id,
				scores: [{ categoryId: skill, score: 3 }]
			});

			const { acts, defaultActId } = await listScorableActs(judge, db);

			expect(defaultActId).toBe(onStage.act.id);
			expect(acts.map((a) => a.status)).toEqual(['onStage']);
		});

		it('is null when neither is waiting, with older unscored Acts still listed', async () => {
			const judge = await aJudge();
			const older = await anActInState('performed', { at: minutesAgo(20) });
			const justPerformed = await anActInState('performed', { at: minutesAgo(5) });
			const onStage = await anActInState('checked_in', { at: minutesAgo(10) });
			const skill = await aCategory();
			for (const { act } of [justPerformed, onStage]) {
				await submitScorecard(judge, db, {
					actId: act.id,
					scores: [{ categoryId: skill, score: 3 }]
				});
			}

			const { acts, defaultActId } = await listScorableActs(judge, db);

			expect(defaultActId).toBeNull();
			expect(acts.map((a) => [a.id, a.status])).toEqual([[older.act.id, 'performed']]);
		});

		it('is the Just Performed Act when nothing is On Stage', async () => {
			const judge = await aJudge();
			const justPerformed = await anActInState('performed', { at: minutesAgo(5) });

			const { acts, defaultActId } = await listScorableActs(judge, db);

			expect(defaultActId).toBe(justPerformed.act.id);
			expect(acts.map((a) => a.status)).toEqual(['justPerformed']);
		});

		it('is null when nothing is On Stage and nothing has performed', async () => {
			expect(await listScorableActs(await aJudge(), db)).toEqual({
				acts: [],
				defaultActId: null
			});
		});
	});

	it('has the same Just Performed Act for every Judge, whoever has scored it', async () => {
		const judge = await aJudge();
		const other = await aJudge();
		const older = await anActInState('performed', { at: minutesAgo(20) });
		const justPerformed = await anActInState('performed', { at: minutesAgo(5) });
		const skill = await aCategory();
		await submitScorecard(judge, db, {
			actId: justPerformed.act.id,
			scores: [{ categoryId: skill, score: 3 }]
		});

		const forJudge = await listScorableActs(judge, db);
		const forOther = await listScorableActs(other, db);

		// Scoring it takes it off this Judge's list without promoting the older Act.
		expect(forJudge.acts.map((a) => [a.id, a.status])).toEqual([[older.act.id, 'performed']]);
		expect(forOther.acts.map((a) => [a.id, a.status])).toEqual([
			[justPerformed.act.id, 'justPerformed'],
			[older.act.id, 'performed']
		]);
	});

	it('makes the previous Act Just Performed when Performed is undone', async () => {
		const judge = await aJudge();
		const previous = await anActInState('performed', { at: minutesAgo(20) });
		const latest = await anActInState('performed', { at: minutesAgo(5) });

		await moveAct(await aStaffMember(), db, latest.act.id, 'undoPerformed');

		const { acts, defaultActId } = await listScorableActs(judge, db);
		expect(acts.map((a) => [a.id, a.status])).toEqual([
			[previous.act.id, 'justPerformed'],
			[latest.act.id, 'onStage']
		]);
		expect(defaultActId).toBe(previous.act.id);
	});

	it('never makes a Withdrawn Act Just Performed, and gives it back only if still the latest', async () => {
		const judge = await aJudge();
		const admin = await anAdmin();
		const previous = await anActInState('performed', { at: minutesAgo(20) });
		const latest = await anActInState('performed', { at: minutesAgo(5) });
		const statuses = async () =>
			(await listScorableActs(judge, db)).acts.map((a) => [a.id, a.status]);

		await moveAct(admin, db, latest.act.id, 'withdraw');
		expect(await statuses()).toEqual([[previous.act.id, 'justPerformed']]);

		await moveAct(admin, db, latest.act.id, 'restore');
		expect(await statuses()).toEqual([
			[latest.act.id, 'justPerformed'],
			[previous.act.id, 'performed']
		]);

		// Another Act performs while it is withdrawn: restoring it no longer makes it Just Performed.
		await moveAct(admin, db, latest.act.id, 'withdraw');
		const newest = await anActInState('performed', { at: minutesAgo(1) });
		await moveAct(admin, db, latest.act.id, 'restore');
		expect(await statuses()).toEqual([
			[newest.act.id, 'justPerformed'],
			[latest.act.id, 'performed'],
			[previous.act.id, 'performed']
		]);
	});

	it('works the default out for the chosen Judge when an Admin scores on behalf', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const other = await aJudge();
		const older = await anActInState('performed', { at: minutesAgo(20) });
		const justPerformed = await anActInState('performed', { at: minutesAgo(5) });
		const skill = await aCategory();
		await submitScorecard(judge, db, {
			actId: justPerformed.act.id,
			scores: [{ categoryId: skill, score: 3 }]
		});

		const forJudge = await listScorableActs(admin, db, { judgeId: judge.userId });
		const forOther = await listScorableActs(admin, db, { judgeId: other.userId });

		expect(forJudge.defaultActId).toBeNull();
		expect(stageNumbers(forJudge.acts)).toEqual([older.act.stageNumber]);
		expect(forOther.defaultActId).toBe(justPerformed.act.id);
		expect(forOther.acts[0].status).toBe('justPerformed');
	});

	it('carries the description and Performer names', async () => {
		const judge = await aJudge();
		const { act } = await anActInState('checked_in');
		await db.update(acts).set({ description: 'A juggling duo' }).where(eq(acts.id, act.id));
		await db
			.insert(performers)
			.values({ actId: act.id, position: 1, firstName: 'Pat', lastName: 'Pal' });

		const [listed] = (await listScorableActs(judge, db)).acts;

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

		expect((await listScorableActs(judge, db)).acts).toEqual([]);
		expect(stageNumbers((await listScorableActs(other, db)).acts)).toEqual([act.stageNumber]);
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

		expect((await listScorableActs(judge, db)).acts).toEqual([]);
	});
});
describe('which Acts can be scored', () => {
	it('lists no Withdrawn or Registered Acts', async () => {
		const judge = await aJudge();
		await anActInState('withdrawn');
		await anActInState('registered');

		expect((await listScorableActs(judge, db)).acts).toEqual([]);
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

		expect((await listScorableActs(judge, db)).acts).toEqual([]);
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

		expect(stageNumbers((await listScorableActs(judge, db)).acts)).toEqual([act.stageNumber]);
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

	it('names the Category a refused score is about', async () => {
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory({ maximum: 10 });
		const flair = await aCategory({ maximum: 5 });

		await expect(
			submitScorecard(judge, db, { actId: act.id, scores: [{ categoryId: skill, score: 5 }] })
		).rejects.toMatchObject({ code: 'validation_failure', categoryId: flair });
		await expect(
			submitScorecard(judge, db, {
				actId: act.id,
				scores: [
					{ categoryId: skill, score: 11 },
					{ categoryId: flair, score: 1 }
				]
			})
		).rejects.toMatchObject({ code: 'validation_failure', categoryId: skill });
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
		expect((await listScorableActs(judge, db)).acts).toEqual([]);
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

		expect(stageNumbers(forJudge.acts)).toEqual([open.stageNumber]);
		expect(stageNumbers(forOther.acts)).toEqual([open.stageNumber, scored.stageNumber]);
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

describe("an Admin's view of an Act's Scorecards", () => {
	it('shows each Category score, the Total, the Judge, who entered it and the edit stamps', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory({ name: `Skill ${crypto.randomUUID()}` });
		const flair = await aCategory({ name: `Flair ${crypto.randomUUID()}`, bonus: true });
		await submitScorecard(judge, db, {
			actId: act.id,
			scores: [
				{ categoryId: skill, score: 7 },
				{ categoryId: flair, score: 4 }
			]
		});

		const cards = await listScorecardsForAct(admin, db, act.id);

		expect(cards).toHaveLength(1);
		expect(cards[0]).toMatchObject({
			actId: act.id,
			judgeId: judge.userId,
			enteredById: judge.userId,
			total: 11,
			lastEditedById: null,
			lastEditedByName: null,
			lastEditedAt: null
		});
		expect(cards[0].judgeName).toEqual(expect.any(String));
		expect(cards[0].scores.map((s) => [s.categoryId, s.score])).toEqual([
			[skill, 7],
			[flair, 4]
		]);
	});

	it('rejects Judges and Staff', async () => {
		const { act } = await anActInState('performed');

		for (const actor of [await aJudge(), await aStaffMember()]) {
			await expect(listScorecardsForAct(actor, db, act.id)).rejects.toMatchObject({
				code: 'not_permitted'
			});
		}
	});
});

async function aSubmittedScorecard() {
	const judge = await aJudge();
	const { act } = await anActInState('performed');
	let { categories } = await listCategories(await anAdmin(), db);
	if (categories.length === 0) {
		await aCategory({ name: 'Skill', maximum: 10 });
		await aCategory({ name: 'Flair', bonus: true });
		({ categories } = await listCategories(await anAdmin(), db));
	}
	const [skill, flair] = categories.map((c) => c.id);
	const { id } = await submitScorecard(judge, db, {
		actId: act.id,
		scores: [
			{ categoryId: skill, score: 7 },
			{ categoryId: flair, score: 4 }
		]
	});
	return { judge, act, id, skill, flair };
}

describe('deleting a Scorecard', () => {
	it("frees the Judge's slot so the Act is scorable by that Judge again", async () => {
		const admin = await anAdmin();
		const { judge, act, id } = await aSubmittedScorecard();
		expect((await listScorableActs(judge, db)).acts.map((a) => a.id)).not.toContain(act.id);

		await deleteScorecard(admin, db, { scorecardId: id });

		expect(await listScorecardsForAct(admin, db, act.id)).toEqual([]);
		expect((await listScorableActs(judge, db)).acts.map((a) => a.id)).toContain(act.id);
	});

	it('unlocks Categories once every Scorecard is deleted', async () => {
		const admin = await anAdmin();
		const first = await aSubmittedScorecard();
		const second = await aSubmittedScorecard();

		await deleteScorecard(admin, db, { scorecardId: first.id });
		expect((await listCategories(admin, db)).locked).toBe(true);
		await deleteScorecard(admin, db, { scorecardId: second.id });

		expect((await listCategories(admin, db)).locked).toBe(false);
	});

	it('fails with a validation failure when the Scorecard does not exist', async () => {
		await expect(
			deleteScorecard(await anAdmin(), db, { scorecardId: crypto.randomUUID() })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});

	it('rejects Judges and Staff, leaving the Scorecard in place', async () => {
		const { act, id } = await aSubmittedScorecard();

		for (const actor of [await aJudge(), await aStaffMember()]) {
			await expect(deleteScorecard(actor, db, { scorecardId: id })).rejects.toMatchObject({
				code: 'not_permitted'
			});
		}
		expect(await listScorecardsForAct(await anAdmin(), db, act.id)).toHaveLength(1);
	});
});

describe('removing the Judge role', () => {
	it('is blocked while the account has Scorecards, then allowed once they are deleted', async () => {
		const admin = await anAdmin();
		const { judge, id } = await aSubmittedScorecard();

		await expect(
			setUserRole(admin, db, { userId: judge.userId, role: null })
		).rejects.toMatchObject({
			code: 'validation_failure',
			message: expect.stringContaining('Delete')
		});
		await expect(
			setUserRole(admin, db, { userId: judge.userId, role: 'staff' })
		).rejects.toMatchObject({ code: 'validation_failure' });

		await deleteScorecard(admin, db, { scorecardId: id });

		expect(await setUserRole(admin, db, { userId: judge.userId, role: null })).toEqual({
			status: 'changed'
		});
	});

	it('does not stop a Judge with Scorecards keeping the Judge role', async () => {
		const admin = await anAdmin();
		const { judge } = await aSubmittedScorecard();

		expect(await setUserRole(admin, db, { userId: judge.userId, role: 'judge' })).toEqual({
			status: 'changed'
		});
	});
});

describe('editing a Scorecard', () => {
	it('replaces the scores and stamps the Admin as last editor with a time', async () => {
		const admin = await anAdmin();
		const { judge, act, id, skill, flair } = await aSubmittedScorecard();
		const before = new Date();

		await editScorecard(admin, db, {
			scorecardId: id,
			scores: [
				{ categoryId: skill, score: 9 },
				{ categoryId: flair, score: null }
			]
		});

		const [card] = await listScorecardsForAct(admin, db, act.id);
		expect(card.total).toBe(9);
		expect(card.lastEditedById).toBe(admin.userId);
		expect(card.lastEditedByName).toEqual(expect.any(String));
		expect(card.lastEditedAt!.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);
		expect(card.judgeId).toBe(judge.userId);
		expect(card.enteredById).toBe(judge.userId);
	});

	it('applies the same score validation as submission and changes nothing when it fails', async () => {
		const admin = await anAdmin();
		const { act, id, skill, flair } = await aSubmittedScorecard();

		await expect(
			editScorecard(admin, db, {
				scorecardId: id,
				scores: [
					{ categoryId: skill, score: 11 },
					{ categoryId: flair, score: 1 }
				]
			})
		).rejects.toMatchObject({ code: 'validation_failure' });

		const [card] = await listScorecardsForAct(admin, db, act.id);
		expect(card.total).toBe(11);
		expect(card.lastEditedAt).toBeNull();
	});

	it('rejects a Scorecard that does not exist', async () => {
		await expect(
			editScorecard(await anAdmin(), db, { scorecardId: crypto.randomUUID(), scores: [] })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});

	it('rejects Judges and Staff', async () => {
		const { id, skill, flair } = await aSubmittedScorecard();

		for (const actor of [await aJudge(), await aStaffMember()]) {
			await expect(
				editScorecard(actor, db, {
					scorecardId: id,
					scores: [
						{ categoryId: skill, score: 1 },
						{ categoryId: flair, score: 1 }
					]
				})
			).rejects.toMatchObject({ code: 'not_permitted' });
		}
	});
});

describe('My Scorecards', () => {
	it("lists only the acting Judge's Scorecards, with Act, per-Category scores and Total", async () => {
		const me = await aJudge();
		const other = await aJudge();
		const { act } = await anActInState('performed');
		const { act: otherAct } = await anActInState('performed');
		const talent = await aCategory({ name: `Talent ${crypto.randomUUID()}`, maximum: 10 });
		const flair = await aCategory({
			name: `Flair ${crypto.randomUUID()}`,
			maximum: 5,
			bonus: true
		});
		await submitScorecard(me, db, {
			actId: act.id,
			scores: [
				{ categoryId: talent, score: 7 },
				{ categoryId: flair, score: null }
			]
		});
		await submitScorecard(other, db, {
			actId: otherAct.id,
			scores: [
				{ categoryId: talent, score: 9 },
				{ categoryId: flair, score: 1 }
			]
		});

		const cards = await listMyScorecards(me, db);

		expect(cards).toHaveLength(1);
		expect(cards[0]).toMatchObject({
			stageNumber: act.stageNumber,
			firstName: act.firstName,
			lastName: act.lastName,
			total: 7
		});
		expect(cards[0].scores.find((s) => s.categoryId === talent)).toMatchObject({ score: 7 });
		expect(cards[0].scores.find((s) => s.categoryId === flair)).toMatchObject({ score: 0 });
	});

	it('rejects actors who are not Judges', async () => {
		for (const actor of [
			await aStaffMember(),
			await aUserWithNoRole(),
			await anAdmin(),
			anAnonymousVisitor()
		]) {
			await expect(listMyScorecards(actor, db)).rejects.toMatchObject({ code: 'not_permitted' });
		}
	});
});
