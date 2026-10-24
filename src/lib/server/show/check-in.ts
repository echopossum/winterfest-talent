import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { actSearchMatches, runningOrder, withPerformers, type Act } from './act-queries.ts';
import { moveAct } from './act-lifecycle.ts';
import { assertCanEnter } from './areas.ts';

export type RunningOrderEntry = Act & { position: number };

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
		.where(runningOrder.where)
		.orderBy(...runningOrder.orderBy);

	return (await withPerformers(db, rows)).map((act, index) => ({ ...act, position: index + 1 }));
}

/** Registered → Checked In, joining the back of the Running Order. */
export async function checkIn(actor: Actor, db: Db, { actId }: { actId: string }): Promise<Act> {
	return moveAct(actor, db, actId, 'checkIn');
}

/** Checked In → Registered, clearing the check-in and queue times. */
export async function undoCheckIn(
	actor: Actor,
	db: Db,
	{ actId }: { actId: string }
): Promise<Act> {
	return moveAct(actor, db, actId, 'undoCheckIn');
}
