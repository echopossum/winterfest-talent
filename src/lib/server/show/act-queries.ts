import { and, asc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, performers } from '../db/schema.ts';
import { DomainError } from './errors.ts';

export type Act = typeof acts.$inferSelect & {
	performers: { firstName: string; lastName: string }[];
};

/** Attaches each Act's Performers, in the order they were entered. */
export async function withPerformers(db: Db, rows: (typeof acts.$inferSelect)[]): Promise<Act[]> {
	if (rows.length === 0) return [];
	const people = await db
		.select()
		.from(performers)
		.where(
			inArray(
				performers.actId,
				rows.map((r) => r.id)
			)
		)
		.orderBy(asc(performers.position));

	return rows.map((act) => ({
		...act,
		performers: people
			.filter((p) => p.actId === act.id)
			.map(({ firstName, lastName }) => ({ firstName, lastName }))
	}));
}

/** Loads one Act with its Performers, or null when there is no such Act. */
export async function findAct(db: Db, actId: string): Promise<Act | null> {
	const rows = await db.select().from(acts).where(eq(acts.id, actId));
	return (await withPerformers(db, rows))[0] ?? null;
}

/**
 * The Running Order: Checked In Acts by when they joined the queue, then Stage Number. Its head is
 * the On Stage Act. Use as `.where(runningOrder.where).orderBy(...runningOrder.orderBy)`.
 */
export const runningOrder = {
	where: eq(acts.status, 'checked_in'),
	orderBy: [asc(acts.queuedAt), asc(acts.stageNumber)]
};

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

/**
 * Search conditions for a query: each space-separated word must match the Stage Number (from its
 * start), the Lead Performer's name, a Performer's name, or the unit number.
 */
export function actSearchMatches(query: string): SQL[] {
	return query
		.split(/\s+/)
		.filter(Boolean)
		.map((word) => {
			const contains = `%${escapeLike(word)}%`;
			return or(
				ilike(sql`${acts.stageNumber}::text`, `${escapeLike(word)}%`),
				ilike(acts.firstName, contains),
				ilike(acts.lastName, contains),
				ilike(sql`${acts.firstName} || ' ' || ${acts.lastName}`, contains),
				ilike(acts.unitNumber, contains),
				sql`exists (select 1 from ${performers} where ${performers.actId} = ${acts.id} and (
					${performers.firstName} ilike ${contains} or ${performers.lastName} ilike ${contains}))`
			) as SQL;
		});
}

/**
 * Moves an Act out of the `from` status, applying `set`, and returns it. Fails with
 * `invalid_act_state` (and `message`) when the Act is missing or not in that status.
 */
export async function transitionAct(
	db: Db,
	actId: string,
	from: (typeof acts.$inferSelect)['status'],
	set: Partial<typeof acts.$inferInsert>,
	message: string
): Promise<Act> {
	const [act] = await db
		.update(acts)
		.set(set)
		.where(and(eq(acts.id, actId), eq(acts.status, from)))
		.returning();
	if (!act) throw new DomainError('invalid_act_state', message);

	return (await withPerformers(db, [act]))[0];
}
