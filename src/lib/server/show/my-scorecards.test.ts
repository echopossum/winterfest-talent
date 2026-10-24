import { describe, expect, it } from 'vitest';
import { createCategory, listMyScorecards, submitScorecard } from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anActInState,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

async function aCategory(name: string, maximum: number, bonus = false) {
	const { id } = await createCategory(await anAdmin(), db, { name, maximum, bonus });
	return id;
}

describe('My Scorecards', () => {
	it("lists only the acting Judge's Scorecards, with Act, per-Category scores and Total", async () => {
		const me = await aJudge();
		const other = await aJudge();
		const { act } = await anActInState('performed');
		const { act: otherAct } = await anActInState('performed');
		const talent = await aCategory(`Talent ${crypto.randomUUID()}`, 10);
		const flair = await aCategory(`Flair ${crypto.randomUUID()}`, 5, true);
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
