import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import {
	actSearchMatches,
	runningOrder,
	withPerformers,
	toShowDayActView,
	type ShowDayActView
} from './act-queries.ts';
import { assertCanEnter } from './areas.ts';

export type RunningOrderEntry = ShowDayActView & { position: number };

/** Every Act still to check in (Registered), by Stage Number, narrowed by the search text. */
export async function searchCheckIn(
	actor: Actor,
	db: Db,
	{ query }: { query: string }
): Promise<ShowDayActView[]> {
	assertCanEnter(actor, 'staff');

	const matches = actSearchMatches(query);

	const rows = await db
		.select()
		.from(acts)
		.where(and(eq(acts.status, 'registered'), ...matches))
		.orderBy(asc(acts.stageNumber));

	return (await withPerformers(db, rows)).map(toShowDayActView);
}

/** Checked In Acts waiting to perform, by when they joined the queue then Stage Number. */
export async function listRunningOrder(actor: Actor, db: Db): Promise<RunningOrderEntry[]> {
	assertCanEnter(actor, 'staff');

	const rows = await db
		.select()
		.from(acts)
		.where(runningOrder.where)
		.orderBy(...runningOrder.orderBy);

	return (await withPerformers(db, rows)).map((act, index) => ({
		...toShowDayActView(act),
		position: index + 1
	}));
}
