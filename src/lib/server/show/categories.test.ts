import { describe, expect, inject, it } from 'vitest';
import { scorecards } from '#lib/server/db/schema.ts';
import { lockCategories } from './categories.ts';
import {
	createCategory,
	deleteCategory,
	listCategories,
	moveCategory,
	submitScorecard,
	updateCategory,
	type Actor
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	anActInState,
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

describe('Categories seeded on first run', () => {
	it("comes with last year's Categories in order", () => {
		expect(inject('categoriesAfterMigration')).toEqual([
			{ name: 'Originality/Creativity', maximum: 10, bonus: false },
			{ name: 'Entertainment Value', maximum: 10, bonus: false },
			{ name: 'Audience Appeal', maximum: 10, bonus: false },
			{ name: 'Skill Level', maximum: 10, bonus: false },
			{ name: 'Aesthetic Appeal', maximum: 10, bonus: false },
			{ name: "Judge's Choice", maximum: 5, bonus: true }
		]);
	});
});

describe('listing Categories', () => {
	it('is empty and unlocked when there are no Categories', async () => {
		expect(await listCategories(await anAdmin(), db)).toEqual({ categories: [], locked: false });
	});
});

async function names(admin: Actor) {
	return (await listCategories(admin, db)).categories.map((c) => c.name);
}

describe('creating a Category', () => {
	it('adds it at the end of the list', async () => {
		const admin = await anAdmin();

		await createCategory(admin, db, { name: 'Stage Presence', maximum: 10, bonus: false });
		const created = await createCategory(admin, db, {
			name: "Judge's Choice",
			maximum: 5,
			bonus: true
		});

		expect((await listCategories(admin, db)).categories).toEqual([
			{ id: expect.any(Number), name: 'Stage Presence', maximum: 10, bonus: false },
			{ id: created.id, name: "Judge's Choice", maximum: 5, bonus: true }
		]);
	});

	it('trims the name', async () => {
		const admin = await anAdmin();

		await createCategory(admin, db, { name: '  Stage Presence ', maximum: 10, bonus: false });

		expect(await names(admin)).toEqual(['Stage Presence']);
	});
});

describe('updating a Category', () => {
	it('changes its name, maximum, and Bonus flag in place', async () => {
		const admin = await anAdmin();
		const first = await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });
		await createCategory(admin, db, { name: 'Appeal', maximum: 10, bonus: false });

		await updateCategory(admin, db, {
			id: first.id,
			name: ' Skill Level ',
			maximum: 5,
			bonus: true
		});

		expect((await listCategories(admin, db)).categories).toEqual([
			{ id: first.id, name: 'Skill Level', maximum: 5, bonus: true },
			{ id: expect.any(Number), name: 'Appeal', maximum: 10, bonus: false }
		]);
	});

	it('rejects invalid details and keeps the Category as it was', async () => {
		const admin = await anAdmin();
		const { id } = await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });

		await expect(
			updateCategory(admin, db, { id, name: ' ', maximum: 10, bonus: false })
		).rejects.toMatchObject({ code: 'validation_failure' });
		await expect(
			updateCategory(admin, db, { id, name: 'Skill', maximum: 0, bonus: false })
		).rejects.toMatchObject({ code: 'validation_failure' });

		expect((await listCategories(admin, db)).categories).toEqual([
			{ id, name: 'Skill', maximum: 10, bonus: false }
		]);
	});

	it('rejects a Category that no longer exists', async () => {
		const admin = await anAdmin();

		await expect(
			updateCategory(admin, db, { id: 999, name: 'Skill', maximum: 10, bonus: false })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});
});

async function threeCategories(admin: Actor) {
	const a = await createCategory(admin, db, { name: 'A', maximum: 10, bonus: false });
	const b = await createCategory(admin, db, { name: 'B', maximum: 10, bonus: false });
	const c = await createCategory(admin, db, { name: 'C', maximum: 10, bonus: false });
	return { a: a.id, b: b.id, c: c.id };
}

describe('reordering Categories', () => {
	it('moves a Category up or down one place', async () => {
		const admin = await anAdmin();
		const { a, c } = await threeCategories(admin);

		await moveCategory(admin, db, { id: c, direction: 'up' });
		expect(await names(admin)).toEqual(['A', 'C', 'B']);

		await moveCategory(admin, db, { id: a, direction: 'down' });
		expect(await names(admin)).toEqual(['C', 'A', 'B']);
	});

	it('leaves the order alone when moving past either end', async () => {
		const admin = await anAdmin();
		const { a, c } = await threeCategories(admin);

		await moveCategory(admin, db, { id: a, direction: 'up' });
		await moveCategory(admin, db, { id: c, direction: 'down' });

		expect(await names(admin)).toEqual(['A', 'B', 'C']);
	});

	it('keeps new Categories at the end after reordering', async () => {
		const admin = await anAdmin();
		const { a } = await threeCategories(admin);

		await moveCategory(admin, db, { id: a, direction: 'down' });
		await createCategory(admin, db, { name: 'D', maximum: 10, bonus: false });

		expect(await names(admin)).toEqual(['B', 'A', 'C', 'D']);
	});

	it('rejects a Category that no longer exists', async () => {
		await expect(
			moveCategory(await anAdmin(), db, { id: 999, direction: 'up' })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});
});

describe('deleting a Category', () => {
	it('removes it and keeps the others in order', async () => {
		const admin = await anAdmin();
		const { b } = await threeCategories(admin);

		await deleteCategory(admin, db, { id: b });

		expect(await names(admin)).toEqual(['A', 'C']);
	});

	it('rejects a Category that no longer exists', async () => {
		await expect(deleteCategory(await anAdmin(), db, { id: 999 })).rejects.toMatchObject({
			code: 'validation_failure'
		});
	});
});

describe('who can manage Categories', () => {
	const nonAdmins = [
		['an anonymous visitor', async () => anAnonymousVisitor()],
		['an account with no role', aUserWithNoRole],
		['Staff', aStaffMember],
		['a Judge', aJudge]
	] as const;

	it.each(nonAdmins)('refuses %s every Category operation', async (_, makeActor) => {
		const admin = await anAdmin();
		const { a } = await threeCategories(admin);
		const actor = await makeActor();
		const details = { name: 'X', maximum: 10, bonus: false };

		const operations = [
			() => listCategories(actor, db),
			() => createCategory(actor, db, details),
			() => updateCategory(actor, db, { id: a, ...details }),
			() => moveCategory(actor, db, { id: a, direction: 'down' }),
			() => deleteCategory(actor, db, { id: a })
		];
		for (const operation of operations) {
			await expect(operation()).rejects.toMatchObject({ code: 'not_permitted' });
		}

		expect((await listCategories(admin, db)).categories.map((c) => [c.name, c.maximum])).toEqual([
			['A', 10],
			['B', 10],
			['C', 10]
		]);
	});
});

describe('Category validation', () => {
	const invalid = [
		['an empty name', { name: '', maximum: 10, bonus: false }],
		['a blank name', { name: '   ', maximum: 10, bonus: false }],
		['a maximum of 0', { name: 'Skill Level', maximum: 0, bonus: false }],
		['a negative maximum', { name: 'Skill Level', maximum: -3, bonus: false }],
		['a fractional maximum', { name: 'Skill Level', maximum: 7.5, bonus: false }]
	] as const;

	it.each(invalid)('rejects %s when creating', async (_, details) => {
		const admin = await anAdmin();

		await expect(createCategory(admin, db, details)).rejects.toMatchObject({
			code: 'validation_failure'
		});
		expect(await names(admin)).toEqual([]);
	});

	it('accepts a maximum of 1', async () => {
		const admin = await anAdmin();

		await createCategory(admin, db, { name: 'Bonus Point', maximum: 1, bonus: true });

		expect(await names(admin)).toEqual(['Bonus Point']);
	});
});

describe('Categories Locked', () => {
	async function afterFirstScorecard() {
		const admin = await anAdmin();
		const first = await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });
		const second = await createCategory(admin, db, { name: 'Appeal', maximum: 10, bonus: false });
		const { act } = await anActInState('performed');
		await submitScorecard(await aJudge(), db, {
			actId: act.id,
			scores: [
				{ categoryId: first.id, score: 5 },
				{ categoryId: second.id, score: 5 }
			]
		});
		return { admin, first: first.id, second: second.id };
	}

	it('is not in force until a Scorecard exists', async () => {
		const admin = await anAdmin();
		await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });

		expect((await listCategories(admin, db)).locked).toBe(false);
	});

	it('is in force once the first Scorecard is submitted', async () => {
		const { admin } = await afterFirstScorecard();

		expect((await listCategories(admin, db)).locked).toBe(true);
	});

	it('rejects creating, updating, reordering, and deleting, leaving Categories as they were', async () => {
		const { admin, first, second } = await afterFirstScorecard();
		const locked = { code: 'categories_locked' };

		await expect(
			createCategory(admin, db, { name: 'New', maximum: 10, bonus: false })
		).rejects.toMatchObject(locked);
		await expect(
			updateCategory(admin, db, { id: first, name: 'Renamed', maximum: 3, bonus: true })
		).rejects.toMatchObject(locked);
		await expect(moveCategory(admin, db, { id: second, direction: 'up' })).rejects.toMatchObject(
			locked
		);
		await expect(deleteCategory(admin, db, { id: first })).rejects.toMatchObject(locked);

		expect((await listCategories(admin, db)).categories).toEqual([
			{ id: first, name: 'Skill', maximum: 10, bonus: false },
			{ id: second, name: 'Appeal', maximum: 10, bonus: false }
		]);
	});
});

describe('Categories Locked is atomic with the first Scorecard', () => {
	it('makes a Category change wait for a Scorecard being created, then refuses it', async () => {
		const admin = await anAdmin();
		const judge = await aJudge();
		await createCategory(admin, db, { name: 'Skill', maximum: 10, bonus: false });
		const { act } = await anActInState('performed');

		let change: Promise<unknown> | undefined;
		let settled = false;
		await db.transaction(async (tx) => {
			// A first Scorecard that is mid-submission: lock taken, row inserted, not yet committed.
			await lockCategories(tx, 'score');
			await tx.insert(scorecards).values({
				actId: act.id,
				judgeId: judge.userId,
				enteredById: judge.userId
			});

			change = createCategory(admin, db, { name: 'Late', maximum: 10, bonus: false }).finally(
				() => (settled = true)
			);
			await new Promise((resolve) => setTimeout(resolve, 300));
			expect(settled).toBe(false);
		});

		await expect(change).rejects.toMatchObject({ code: 'categories_locked' });
		expect(await names(admin)).toEqual(['Skill']);
	});
});

describe('Category name limit', () => {
	it('accepts 100 characters and rejects 101, on create and update', async () => {
		const admin = await anAdmin();
		const { id } = await createCategory(admin, db, {
			name: 'a'.repeat(100),
			maximum: 10,
			bonus: false
		});
		await expect(
			createCategory(admin, db, { name: 'a'.repeat(101), maximum: 10, bonus: false })
		).rejects.toMatchObject({ code: 'validation_failure' });
		await expect(
			updateCategory(admin, db, { id, name: 'b'.repeat(101), maximum: 10, bonus: false })
		).rejects.toMatchObject({ code: 'validation_failure' });
		await updateCategory(admin, db, { id, name: 'b'.repeat(100), maximum: 10, bonus: false });
	});
});
