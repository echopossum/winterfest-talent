import { desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { transitionAct, withPerformers, type Act } from './act-queries.ts';
import { assertCanEnter } from './areas.ts';
import { listRunningOrder } from './check-in.ts';

const upNextCount = 5;
const recentlyPerformedCount = 5;

export type Backstage = {
	onStage: Act | null;
	next: Act[];
	recentlyPerformed: Act[];
};

/** The On Stage Act, the next few Acts, and the most recently performed Acts. */
export async function getBackstage(actor: Actor, db: Db): Promise<Backstage> {
	assertCanEnter(actor, 'staff');

	const [onStage = null, ...rest] = await listRunningOrder(actor, db);
	const performed = await db
		.select()
		.from(acts)
		.where(eq(acts.status, 'performed'))
		.orderBy(desc(acts.performedAt), desc(acts.stageNumber))
		.limit(recentlyPerformedCount);

	return {
		onStage,
		next: rest.slice(0, upNextCount),
		recentlyPerformed: await withPerformers(db, performed)
	};
}

/** Checked In → Performed, leaving the Running Order. */
export async function markPerformed(
	actor: Actor,
	db: Db,
	{ actId }: { actId: string }
): Promise<Act> {
	assertCanEnter(actor, 'staff');

	return transitionAct(
		db,
		actId,
		'checked_in',
		{ status: 'performed', performedAt: new Date() },
		'This Act is not in the Running Order.'
	);
}

/** Moves a Checked In Act to the back of the Running Order. */
export async function sendToBack(actor: Actor, db: Db, { actId }: { actId: string }): Promise<Act> {
	assertCanEnter(actor, 'staff');

	return transitionAct(
		db,
		actId,
		'checked_in',
		{ queuedAt: new Date() },
		'This Act is not in the Running Order.'
	);
}

/** Performed → Checked In, keeping its queue time so it returns to its previous position. */
export async function undoPerformed(
	actor: Actor,
	db: Db,
	{ actId }: { actId: string }
): Promise<Act> {
	assertCanEnter(actor, 'staff');

	return transitionAct(
		db,
		actId,
		'performed',
		{ status: 'checked_in', performedAt: null },
		'This Act has not performed.'
	);
}
