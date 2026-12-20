import { asc, desc, eq, gt, lt, sql } from 'drizzle-orm';
import type { Db, Tx } from '../db/client.ts';
import { category, scorecards } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';
import { limits, tooLong } from './limits.ts';

export type Category = { id: number; name: string; maximum: number; bonus: boolean };
export type CategoryDetails = Omit<Category, 'id'>;

/** Every Category in position order, and whether Categories Locked is in force. */
export async function listCategories(
	actor: Actor,
	db: Db
): Promise<{ categories: Category[]; locked: boolean }> {
	assertCanEnter(actor, 'admin');

	const categories = await db
		.select({
			id: category.id,
			name: category.name,
			maximum: category.maximum,
			bonus: category.bonus
		})
		.from(category)
		.orderBy(asc(category.position), asc(category.id));

	return { categories, locked: await isLocked(db) };
}

/** Categories Locked: in force once any Scorecard exists. */
async function isLocked(db: Pick<Db, 'select'>): Promise<boolean> {
	const [first] = await db.select({ id: scorecards.id }).from(scorecards).limit(1);
	return first !== undefined;
}

// Lock order: the Act lifecycle lock (7302, see lockActLifecycle) is always taken before this one.
const categoriesLockKey = 7301;

/**
 * Serializes Category changes against the first Scorecard. Changes take the lock exclusively and
 * submissions share it, so a change never slips in beside a Scorecard that is being created.
 * Held until the transaction ends.
 */
export async function lockCategories(tx: Tx, mode: 'change' | 'score'): Promise<void> {
	await tx.execute(
		mode === 'change'
			? sql`select pg_advisory_xact_lock(${categoriesLockKey})`
			: sql`select pg_advisory_xact_lock_shared(${categoriesLockKey})`
	);
}

/** Runs a Category change in a transaction that holds the lock and has checked Categories are not Locked. */
async function changeWhileUnlocked<T>(db: Db, change: (tx: Tx) => Promise<T>): Promise<T> {
	return db.transaction(async (tx) => {
		await lockCategories(tx, 'change');
		if (await isLocked(tx)) throw new DomainError('categories_locked');
		return change(tx);
	});
}

/** Adds a Category at the end of the list. */
export async function createCategory(
	actor: Actor,
	db: Db,
	details: CategoryDetails
): Promise<{ id: number }> {
	assertCanEnter(actor, 'admin');
	const values = validDetails(details);

	return changeWhileUnlocked(db, async (tx) => {
		const [created] = await tx
			.insert(category)
			.values({
				...values,
				position: sql`(select coalesce(max(${category.position}), 0) + 1 from ${category})`
			})
			.returning({ id: category.id });
		return created;
	});
}

/** Changes a Category's name, maximum, and Bonus flag, keeping its place in the list. */
export async function updateCategory(
	actor: Actor,
	db: Db,
	{ id, ...details }: Category
): Promise<void> {
	assertCanEnter(actor, 'admin');
	const values = validDetails(details);

	await changeWhileUnlocked(db, async (tx) => {
		const updated = await tx
			.update(category)
			.set(values)
			.where(eq(category.id, id))
			.returning({ id: category.id });
		if (updated.length === 0) throw missingCategory();
	});
}

/** Swaps a Category with its neighbour above or below; at either end of the list nothing changes. */
export async function moveCategory(
	actor: Actor,
	db: Db,
	{ id, direction }: { id: number; direction: 'up' | 'down' }
): Promise<void> {
	assertCanEnter(actor, 'admin');

	await changeWhileUnlocked(db, async (tx) => {
		const [moving] = await tx
			.select({ id: category.id, position: category.position })
			.from(category)
			.where(eq(category.id, id))
			.for('update');
		if (!moving) throw missingCategory();

		const [neighbour] = await tx
			.select({ id: category.id, position: category.position })
			.from(category)
			.where(
				direction === 'up'
					? lt(category.position, moving.position)
					: gt(category.position, moving.position)
			)
			.orderBy(direction === 'up' ? desc(category.position) : asc(category.position))
			.limit(1)
			.for('update');
		if (!neighbour) return;

		await tx.update(category).set({ position: neighbour.position }).where(eq(category.id, id));
		await tx
			.update(category)
			.set({ position: moving.position })
			.where(eq(category.id, neighbour.id));
	});
}

/** Removes a Category. The rest keep their order. */
export async function deleteCategory(actor: Actor, db: Db, { id }: { id: number }): Promise<void> {
	assertCanEnter(actor, 'admin');

	await changeWhileUnlocked(db, async (tx) => {
		const deleted = await tx
			.delete(category)
			.where(eq(category.id, id))
			.returning({ id: category.id });
		if (deleted.length === 0) throw missingCategory();
	});
}

const missingCategory = () =>
	new DomainError('validation_failure', 'That Category no longer exists.');

/** A Category needs a non-empty name and a whole-number maximum of at least 1. */
function validDetails(details: CategoryDetails): CategoryDetails {
	const name = details.name.trim();
	if (!name) throw new DomainError('validation_failure', 'Enter a name for the Category.');
	if (name.length > limits.categoryName) {
		throw new DomainError('validation_failure', tooLong('The name', limits.categoryName));
	}
	if (!Number.isInteger(details.maximum) || details.maximum < 1) {
		throw new DomainError(
			'validation_failure',
			'The maximum must be a whole number of at least 1.'
		);
	}
	return { name, maximum: details.maximum, bonus: details.bonus };
}
