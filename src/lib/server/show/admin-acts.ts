import { and, asc } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { actSearchMatches, findAct, withPerformers, type Act } from './act-queries.ts';
import { assertCanEnter } from './areas.ts';
import { formatPhone } from './act-details.ts';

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

/** `getActForAdmin` with the phone formatted for display, as the Admin Act page shows it. */
export async function getAdminActView(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminActRow | null> {
	const act = await getActForAdmin(actor, db, actId);
	return act && { ...act, phone: formatPhone(act.phone) };
}
