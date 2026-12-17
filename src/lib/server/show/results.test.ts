import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { scorecards, scorecardScores, user } from '#lib/server/db/schema.ts';
import {
	DomainError,
	createCategory,
	getActJudgeTotals,
	getResults,
	listScorecardsForAct,
	moveAct,
	type Actor
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anActInState,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

async function aCategory() {
	const { id } = await createCategory(await anAdmin(), db, {
		name: `Category ${crypto.randomUUID()}`,
		maximum: 100,
		bonus: false
	});
	return id;
}

/** Stores a Scorecard for the Act from the Judge with the given Scorecard Total. */
async function scoreCard(actId: string, judgeId: string, categoryId: number, total: number) {
	const [card] = await db
		.insert(scorecards)
		.values({ actId, judgeId, enteredById: judgeId })
		.returning({ id: scorecards.id });
	await db.insert(scorecardScores).values({ scorecardId: card.id, categoryId, score: total });
}

/** An Act that has performed, with a Scorecard Total from each of the first Judges. */
async function aScoredAct(judges: { userId: string }[], categoryId: number, totals: number[]) {
	const { act } = await anActInState('performed');
	for (const [i, total] of totals.entries()) {
		await scoreCard(act.id, judges[i].userId, categoryId, total);
	}
	return act;
}

describe('the Results', () => {
	it('ranks Acts by Act Score, the sum of their Scorecard Totals, leaving out Withdrawn Acts', async () => {
		const judges = [await aJudge(), await aJudge()];
		const category = await aCategory();
		const low = await aScoredAct(judges, category, [10, 20]);
		const high = await aScoredAct(judges, category, [50, 40]);
		const { act: withdrawn } = await anActInState('withdrawn');
		await scoreCard(withdrawn.id, judges[0].userId, category, 99);

		const { rows } = await getResults(await anAdmin(), db);

		expect(rows.map((r) => [r.id, r.actScore])).toEqual([
			[high.id, 90],
			[low.id, 30]
		]);
	});

	it('ranks Acts with no Scorecards with an Act Score of 0', async () => {
		const { act } = await anActInState('performed');

		const row = (await getResults(await anAdmin(), db)).rows.find((r) => r.id === act.id);

		expect(row).toMatchObject({ actScore: 0, scorecardCount: 0 });
	});

	it('orders Acts with equal Act Scores by Stage Number ascending', async () => {
		const judges = [await aJudge()];
		const category = await aCategory();
		const first = await aScoredAct(judges, category, [42]);
		const second = await aScoredAct(judges, category, [42]);

		const { rows } = await getResults(await anAdmin(), db);
		const ids = rows.filter((r) => [first.id, second.id].includes(r.id)).map((r) => r.id);

		expect(first.stageNumber).toBeLessThan(second.stageNumber);
		expect(ids).toEqual([first.id, second.id]);
	});

	it("scores an Act as the sum of the Scorecard Totals the Admin's view reports", async () => {
		const judges = [await aJudge(), await aJudge()];
		const category = await aCategory();
		const admin = await anAdmin();
		const act = await aScoredAct(judges, category, [17, 33]);

		const reported = (await listScorecardsForAct(admin, db, act.id)).reduce(
			(sum, c) => sum + c.total,
			0
		);
		const row = (await getResults(admin, db)).rows.find((r) => r.id === act.id);

		expect(row?.actScore).toBe(reported);
		expect(row?.actScore).toBe(50);
	});

	it('drops a withdrawn Performed Act from the Results and restores it with its Scorecards', async () => {
		const judges = [await aJudge(), await aJudge()];
		const category = await aCategory();
		const admin = await anAdmin();
		const act = await aScoredAct(judges, category, [30, 45]);
		const before = (await getResults(admin, db)).rows.find((r) => r.id === act.id);
		expect(before?.actScore).toBe(75);

		await moveAct(admin, db, act.id, 'withdraw');
		expect((await getResults(admin, db)).rows.map((r) => r.id)).not.toContain(act.id);

		await moveAct(admin, db, act.id, 'restore');
		const after = (await getResults(admin, db)).rows.find((r) => r.id === act.id);
		expect(after).toEqual(before);
	});

	it('flags Acts with fewer Scorecards than the Judging Panel, and counts them', async () => {
		const judges = [await aJudge(), await aJudge(), await aJudge()];
		await anAdmin(); // Admins are not on the Judging Panel
		await aStaffMember();
		const category = await aCategory();
		const complete = await aScoredAct(judges, category, [1, 2, 3]);
		const short = await aScoredAct(judges, category, [1, 2]);
		const unscored = await aScoredAct(judges, category, []);

		const results = await getResults(await anAdmin(), db);

		expect(results.panelSize).toBe(3);
		const byId = Object.fromEntries(results.rows.map((r) => [r.id, r]));
		expect(byId[complete.id]).toMatchObject({ scorecardCount: 3, short: false });
		expect(byId[short.id]).toMatchObject({ scorecardCount: 2, short: true });
		expect(byId[unscored.id]).toMatchObject({ scorecardCount: 0, short: true });
		expect(results.shortCount).toBe(2);
	});

	it('gives tied Acts equal rank and skips the ranks they share', async () => {
		const judge = await aJudge();
		const category = await aCategory();
		const first = await aScoredAct([judge], category, [90]);
		const tiedA = await aScoredAct([judge], category, [70]);
		const tiedB = await aScoredAct([judge], category, [70]);
		const last = await aScoredAct([judge], category, [10]);

		const { rows } = await getResults(await anAdmin(), db);

		expect(rows.map((r) => [r.id, r.rank, r.tied])).toEqual([
			[first.id, 1, false],
			[tiedA.id, 2, true],
			[tiedB.id, 2, true],
			[last.id, 4, false]
		]);
	});

	it('carries contact details only for the top 5', async () => {
		const judge = await aJudge();
		const category = await aCategory();
		for (const total of [70, 60, 50, 40, 30, 20]) await aScoredAct([judge], category, [total]);

		const { rows } = await getResults(await anAdmin(), db);

		expect(rows.map((r) => r.contact)).toEqual([
			...Array(5).fill({ email: 'sam@example.test', phone: '5551234567' }),
			null
		]);
		expect(rows[5]).not.toHaveProperty('email');
		expect(rows[5]).not.toHaveProperty('phone');
	});

	it('extends contact details to every Act tied at the cut-off', async () => {
		const judge = await aJudge();
		const category = await aCategory();
		for (const total of [90, 80, 70, 60]) await aScoredAct([judge], category, [total]);
		for (let i = 0; i < 3; i++) await aScoredAct([judge], category, [50]);
		await aScoredAct([judge], category, [10]);

		const { rows } = await getResults(await anAdmin(), db);

		expect(rows.map((r) => r.contact !== null)).toEqual([
			true,
			true,
			true,
			true,
			true,
			true,
			true,
			false
		]);
	});

	it('rejects everyone who is not an Admin', async () => {
		const actors: Actor[] = [
			anAnonymousVisitor(),
			await aUserWithNoRole(),
			await aStaffMember(),
			await aJudge()
		];
		for (const actor of actors) {
			await expect(getResults(actor, db)).rejects.toBeInstanceOf(DomainError);
		}
	});
});

describe("an Act's Scorecard Totals per Judge", () => {
	it('lists every Judge on the panel, with a null total for a missing Scorecard', async () => {
		const scored = await aJudge();
		const missing = await aJudge();
		const category = await aCategory();
		const act = await aScoredAct([scored], category, [38]);

		const lines = await getActJudgeTotals(await anAdmin(), db, act.id);

		expect(lines.find((l) => l.judgeId === scored.userId)).toMatchObject({ total: 38 });
		expect(lines.find((l) => l.judgeId === missing.userId)).toMatchObject({ total: null });
	});

	it('keeps a Scorecard whose Judge has left the panel, after the panel', async () => {
		const judge = await aJudge();
		const former = await aJudge();
		const category = await aCategory();
		const act = await aScoredAct([judge, former], category, [30, 20]);
		await db.update(user).set({ role: null }).where(eq(user.id, former.userId));

		const lines = await getActJudgeTotals(await anAdmin(), db, act.id);

		expect(lines.at(-1)).toMatchObject({ judgeId: former.userId, total: 20 });
		expect(lines.find((l) => l.judgeId === judge.userId)).toMatchObject({ total: 30 });
	});

	it('rejects everyone who is not an Admin', async () => {
		const { act } = await anActInState('performed');
		for (const actor of [await aStaffMember(), await aJudge(), anAnonymousVisitor()]) {
			await expect(getActJudgeTotals(actor, db, act.id)).rejects.toBeInstanceOf(DomainError);
		}
	});
});
