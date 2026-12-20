import { and, asc } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { actSearchMatches, findAct, withPerformers } from './act-queries.ts';
import { toAdminActView, type AdminActView } from './act-views.ts';
import { assertCanEnter } from './areas.ts';

/** Every Act in any state, by Stage Number, narrowed by the search text. Admin only. */
export async function listAllActs(
	actor: Actor,
	db: Db,
	{ query }: { query: string }
): Promise<AdminActView[]> {
	assertCanEnter(actor, 'admin');

	const rows = await db
		.select()
		.from(acts)
		.where(and(...actSearchMatches(query)))
		.orderBy(asc(acts.stageNumber));

	return (await withPerformers(db, rows)).map(toAdminActView);
}

/** One Act in any state. Admin only; null when there is no such Act. */
export async function getAdminActView(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminActView | null> {
	assertCanEnter(actor, 'admin');

	const act = await findAct(db, actId);
	return act ? toAdminActView(act) : null;
}
