import { desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { withPerformers, withoutMediaLink, type ActWithoutMediaLink } from './act-queries.ts';
import { assertCanEnter } from './areas.ts';
import { listRunningOrder } from './check-in.ts';

const upNextCount = 5;
const recentlyPerformedCount = 5;

export type Backstage = {
	onStage: ActWithoutMediaLink | null;
	next: ActWithoutMediaLink[];
	recentlyPerformed: ActWithoutMediaLink[];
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
		recentlyPerformed: (await withPerformers(db, performed)).map(withoutMediaLink)
	};
}
