import { asc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, scorecards } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { withPerformers } from './act-queries.ts';
import { toShowDayActView, type ShowDayActView } from './act-views.ts';
import { assertCanEnter } from './areas.ts';
import { readStage } from './stage.ts';

export type RunningOrderEntry = ShowDayActView & { position: number; hasScorecard: boolean };

/** Every Act still to check in (Registered), by Stage Number. */
export async function listCheckIn(actor: Actor, db: Db): Promise<ShowDayActView[]> {
	assertCanEnter(actor, 'staff');

	const rows = await db
		.select()
		.from(acts)
		.where(eq(acts.status, 'registered'))
		.orderBy(asc(acts.stageNumber));

	return (await withPerformers(db, rows)).map(toShowDayActView);
}

/** Checked In Acts waiting to perform, by when they joined the queue then Stage Number. */
export async function listRunningOrder(actor: Actor, db: Db): Promise<RunningOrderEntry[]> {
	assertCanEnter(actor, 'staff');

	const { runningOrder } = await readStage(db);

	const scored = runningOrder.length
		? new Set(
				(
					await db
						.selectDistinct({ actId: scorecards.actId })
						.from(scorecards)
						.where(
							inArray(
								scorecards.actId,
								runningOrder.map((act) => act.id)
							)
						)
				).map((row) => row.actId)
			)
		: new Set<string>();

	return (await withPerformers(db, runningOrder)).map((act, index) => ({
		...toShowDayActView(act),
		position: index + 1,
		hasScorecard: scored.has(act.id)
	}));
}
