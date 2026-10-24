import { describe, expect, it } from 'vitest';
import {
	createCategory,
	deleteScorecard,
	editScorecard,
	listCategories,
	listScorableActs,
	listScorecardsForAct,
	setUserRole,
	submitScorecard
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import { aJudge, aStaffMember, anActInState, anAdmin } from '../../../test/factories.ts';

async function aCategory(name: string, options: { maximum?: number; bonus?: boolean } = {}) {
	const { id } = await createCategory(await anAdmin(), db, {
		name,
		maximum: options.maximum ?? 10,
		bonus: options.bonus ?? false
	});
	return id;
}

describe("an Admin's view of an Act's Scorecards", () => {
	it('shows each Category score, the Total, the Judge, who entered it and the edit stamps', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		const { act } = await anActInState('performed');
		const skill = await aCategory(`Skill ${crypto.randomUUID()}`);
		const flair = await aCategory(`Flair ${crypto.randomUUID()}`, { bonus: true });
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
		await aCategory('Skill', { maximum: 10 });
		await aCategory('Flair', { bonus: true });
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
		expect((await listScorableActs(judge, db)).map((a) => a.id)).not.toContain(act.id);

		await deleteScorecard(admin, db, { scorecardId: id });

		expect(await listScorecardsForAct(admin, db, act.id)).toEqual([]);
		expect((await listScorableActs(judge, db)).map((a) => a.id)).toContain(act.id);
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
