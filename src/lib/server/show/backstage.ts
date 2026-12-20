import type { Db } from '../db/client.ts';
import type { Actor } from './actor.ts';
import { withPerformers } from './act-queries.ts';
import { toShowDayActView, type ShowDayActView } from './act-views.ts';
import { assertCanEnter } from './areas.ts';
import { listRunningOrder } from './check-in.ts';
import { readStage } from './stage.ts';

const upNextCount = 5;
const recentlyPerformedCount = 5;

export type Backstage = {
	onStage: ShowDayActView | null;
	next: ShowDayActView[];
	recentlyPerformed: ShowDayActView[];
};

/** The On Stage Act, the next few Acts, and the most recently performed Acts. */
export async function getBackstage(actor: Actor, db: Db): Promise<Backstage> {
	assertCanEnter(actor, 'staff');

	const [onStage = null, ...rest] = await listRunningOrder(actor, db);
	const { performed } = await readStage(db);

	return {
		onStage,
		next: rest.slice(0, upNextCount),
		recentlyPerformed: (await withPerformers(db, performed.slice(0, recentlyPerformedCount))).map(
			toShowDayActView
		)
	};
}
