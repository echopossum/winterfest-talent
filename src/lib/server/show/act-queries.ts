import { asc, eq, inArray, ne } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, performers, scorecards } from '../db/schema.ts';
import type { Act } from './act-views.ts';

/** The one definition of "not Withdrawn", for every query that needs it. */
export const notWithdrawn = ne(acts.status, 'withdrawn');

/** Attaches each Act's Performers, in the order they were entered. */
export async function withPerformers(
	db: Pick<Db, 'select'>,
	rows: (typeof acts.$inferSelect)[]
): Promise<Act[]> {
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
 * Which of the Acts have a Scorecard. The one fact behind both the Check-In running order's
 * "has a Scorecard" flag and the lifecycle guard that refuses to undo or withdraw a scored Act.
 */
export async function actIdsWithScorecards(
	db: Pick<Db, 'selectDistinct'>,
	actIds: string[]
): Promise<Set<string>> {
	if (actIds.length === 0) return new Set();
	const rows = await db
		.selectDistinct({ actId: scorecards.actId })
		.from(scorecards)
		.where(inArray(scorecards.actId, actIds));
	return new Set(rows.map((row) => row.actId));
}
