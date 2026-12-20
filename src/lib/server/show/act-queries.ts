import { asc, eq, ilike, inArray, ne, or, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, performers } from '../db/schema.ts';

/** The one definition of "not Withdrawn", for every query that needs it. */
export const notWithdrawn = ne(acts.status, 'withdrawn');

export type Act = typeof acts.$inferSelect & {
	performers: { firstName: string; lastName: string }[];
};

/**
 * An Act as Staff and Judges see it: only the fields their pages show. Contact Details, the owning
 * account and the Media Link are Admin-only, so they are left out by default.
 */
export type StaffActView = Pick<
	Act,
	| 'id'
	| 'stageNumber'
	| 'status'
	| 'firstName'
	| 'lastName'
	| 'unitType'
	| 'unitNumber'
	| 'council'
	| 'description'
	| 'performers'
	| 'checkedInAt'
	| 'queuedAt'
	| 'performedAt'
>;

/** Keeps only the allowlisted fields of an Act, so a column added later stays private. */
export function toStaffActView(act: Act): StaffActView {
	return {
		id: act.id,
		stageNumber: act.stageNumber,
		status: act.status,
		firstName: act.firstName,
		lastName: act.lastName,
		unitType: act.unitType,
		unitNumber: act.unitNumber,
		council: act.council,
		description: act.description,
		performers: act.performers,
		checkedInAt: act.checkedInAt,
		queuedAt: act.queuedAt,
		performedAt: act.performedAt
	};
}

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
 * The Running Order: Checked In Acts by when they joined the queue, then Stage Number. Its head is
 * the On Stage Act. Use as `.where(runningOrder.where).orderBy(...runningOrder.orderBy)`.
 */
export const runningOrder = {
	where: eq(acts.status, 'checked_in'),
	orderBy: [asc(acts.queuedAt), asc(acts.stageNumber)]
};

/** The head of the Running Order, or null when nothing is waiting to perform. */
export async function onStageActId(db: Pick<Db, 'select'>): Promise<string | null> {
	const [onStage] = await db
		.select({ id: acts.id })
		.from(acts)
		.where(runningOrder.where)
		.orderBy(...runningOrder.orderBy)
		.limit(1);
	return onStage?.id ?? null;
}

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
