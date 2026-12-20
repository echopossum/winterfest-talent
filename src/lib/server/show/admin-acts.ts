import { and, asc } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { actSearchMatches, findAct, withPerformers, type Act } from './act-queries.ts';
import { assertCanEnter } from './areas.ts';

export type AdminActRow = Act;

/** Every Act in any state, by Stage Number, narrowed by the search text. Admin only. */
export async function listAllActs(
	actor: Actor,
	db: Db,
	{ query }: { query: string }
): Promise<AdminActRow[]> {
	assertCanEnter(actor, 'admin');

	const rows = await db
		.select()
		.from(acts)
		.where(and(...actSearchMatches(query)))
		.orderBy(asc(acts.stageNumber));

	return withPerformers(db, rows);
}

/** One Act in any state. Admin only; null when there is no such Act. */
export async function getActForAdmin(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminActRow | null> {
	assertCanEnter(actor, 'admin');

	return findAct(db, actId);
}

/** One Act in any state, as the Admin Act page reads it. Admin only; null when there is no such Act. */
export async function getAdminActView(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminActRow | null> {
	return getActForAdmin(actor, db, actId);
}
