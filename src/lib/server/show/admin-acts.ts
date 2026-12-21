import { and, asc } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { actSearchMatches, findAct, withPerformers } from './act-queries.ts';
import { toAdminActView, type AdminActView } from './act-views.ts';
import { assertCanEnter } from './areas.ts';
import { readStage } from './stage.ts';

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

	const { onStage } = await readStage(db);
	return (await withPerformers(db, rows)).map((act) => toAdminActView(act, act.id === onStage?.id));
}

/** One Act in any state. Admin only; null when there is no such Act. */
export async function getAdminActView(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminActView | null> {
	assertCanEnter(actor, 'admin');

	const act = await findAct(db, actId);
	if (!act) return null;
	const { onStage } = await readStage(db);
	return toAdminActView(act, act.id === onStage?.id);
}
