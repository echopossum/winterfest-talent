import { and, asc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, performers } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import type { Act } from './acts.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';

export type RunningOrderEntry = Act & { position: number };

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

/** Every Act still to check in (Registered), by Stage Number, narrowed by the search text. */
export async function searchCheckIn(
	actor: Actor,
	db: Db,
	{ query }: { query: string }
): Promise<Act[]> {
	assertCanEnter(actor, 'staff');

	const matches = actSearchMatches(query);

	const rows = await db
		.select()
		.from(acts)
		.where(and(eq(acts.status, 'registered'), ...matches))
		.orderBy(asc(acts.stageNumber));

	return withPerformers(db, rows);
}

/** Checked In Acts waiting to perform, by when they joined the queue then Stage Number. */
export async function listRunningOrder(actor: Actor, db: Db): Promise<RunningOrderEntry[]> {
	assertCanEnter(actor, 'staff');

	const rows = await db
		.select()
		.from(acts)
		.where(eq(acts.status, 'checked_in'))
		.orderBy(asc(acts.queuedAt), asc(acts.stageNumber));

	return (await withPerformers(db, rows)).map((act, index) => ({ ...act, position: index + 1 }));
}

/** Registered → Checked In, joining the back of the Running Order. */
export async function checkIn(actor: Actor, db: Db, { actId }: { actId: string }): Promise<Act> {
	assertCanEnter(actor, 'staff');

	const now = new Date();
	const [act] = await db
		.update(acts)
		.set({ status: 'checked_in', checkedInAt: now, queuedAt: now })
		.where(and(eq(acts.id, actId), eq(acts.status, 'registered')))
		.returning();
	if (!act) throw new DomainError('invalid_act_state', 'This Act cannot be checked in.');

	return (await withPerformers(db, [act]))[0];
}

/** Checked In → Registered, clearing the check-in and queue times. */
export async function undoCheckIn(
	actor: Actor,
	db: Db,
	{ actId }: { actId: string }
): Promise<Act> {
	assertCanEnter(actor, 'staff');

	const [act] = await db
		.update(acts)
		.set({ status: 'registered', checkedInAt: null, queuedAt: null })
		.where(and(eq(acts.id, actId), eq(acts.status, 'checked_in')))
		.returning();
	if (!act) throw new DomainError('invalid_act_state', 'This Act is not Checked In.');

	return (await withPerformers(db, [act]))[0];
}
