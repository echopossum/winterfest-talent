import { and, desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import type { Act } from './acts.ts';
import { assertCanEnter } from './areas.ts';
import { listRunningOrder, withPerformers } from './check-in.ts';
import { DomainError } from './errors.ts';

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
		.orderBy(desc(acts.performedAt))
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

	const [act] = await db
		.update(acts)
		.set({ status: 'performed', performedAt: new Date() })
		.where(and(eq(acts.id, actId), eq(acts.status, 'checked_in')))
		.returning();
	if (!act) throw new DomainError('invalid_act_state', 'This Act is not in the Running Order.');

	return (await withPerformers(db, [act]))[0];
}

/** Moves a Checked In Act to the back of the Running Order. */
export async function sendToBack(
	actor: Actor,
	db: Db,
	{ actId }: { actId: string }
): Promise<Act> {
	assertCanEnter(actor, 'staff');

	const [act] = await db
		.update(acts)
		.set({ queuedAt: new Date() })
		.where(and(eq(acts.id, actId), eq(acts.status, 'checked_in')))
		.returning();
	if (!act) throw new DomainError('invalid_act_state', 'This Act is not in the Running Order.');

	return (await withPerformers(db, [act]))[0];
}

/** Performed → Checked In, keeping its queue time so it returns to its previous position. */
export async function undoPerformed(
	actor: Actor,
	db: Db,
	{ actId }: { actId: string }
): Promise<Act> {
	assertCanEnter(actor, 'staff');

	const [act] = await db
		.update(acts)
		.set({ status: 'checked_in', performedAt: null })
		.where(and(eq(acts.id, actId), eq(acts.status, 'performed')))
		.returning();
	if (!act) throw new DomainError('invalid_act_state', 'This Act has not performed.');

	return (await withPerformers(db, [act]))[0];
}
