import { and, asc, eq, ne } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, performers } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { parseActDetails, type ActDetailsInput } from './act-details.ts';
import { DomainError } from './errors.ts';
import { isRegistrationOpen } from './settings.ts';

export type Act = typeof acts.$inferSelect & {
	performers: { firstName: string; lastName: string }[];
};

const oneActivePerOwner = 'acts_one_active_per_owner';

/** True for the Postgres error raised when the "one non-Withdrawn Act per owner" index is violated. */
export function isSecondActiveAct(e: unknown): boolean {
	for (let error = e; error instanceof Error; error = error.cause) {
		const pg = error as Error & { code?: string; constraint_name?: string };
		if (pg.code === '23505' && pg.constraint_name === oneActivePerOwner) return true;
	}
	return false;
}

async function withPerformers(db: Db, act: typeof acts.$inferSelect): Promise<Act> {
	const rows = await db
		.select({ firstName: performers.firstName, lastName: performers.lastName })
		.from(performers)
		.where(eq(performers.actId, act.id))
		.orderBy(asc(performers.position));

	return { ...act, performers: rows };
}

/**
 * Registers a new Act owned by the signed-in actor and assigns its permanent Stage Number.
 * Requires Registration Open, and the account must not already have a non-Withdrawn Act.
 */
export async function registerAct(actor: Actor, db: Db, input: ActDetailsInput): Promise<Act> {
	if (actor.kind === 'anonymous') throw new DomainError('not_permitted');
	if (!(await isRegistrationOpen(db))) throw new DomainError('registration_closed');

	const { performers: performerNames, ...details } = parseActDetails(input);

	try {
		return await db.transaction(async (tx) => {
			const [act] = await tx
				.insert(acts)
				.values({ ...details, ownerId: actor.userId })
				.returning();

			if (performerNames.length > 0) {
				await tx
					.insert(performers)
					.values(performerNames.map((name, position) => ({ ...name, actId: act.id, position })));
			}

			return { ...act, performers: performerNames };
		});
	} catch (e) {
		if (isSecondActiveAct(e)) throw new DomainError('already_has_act');
		throw e;
	}
}

type ActRow = typeof acts.$inferSelect;

/**
 * Why the owning account can't edit or withdraw an Act right now, or null when it can: only while
 * the Act is Registered and Registration Open is on. (Admins are exempt, and don't ask.)
 */
export function ownerChangeBlock(
	status: ActRow['status'],
	registrationOpen: boolean
): 'act_locked' | 'registration_closed' | null {
	if (status !== 'registered') return 'act_locked';
	return registrationOpen ? null : 'registration_closed';
}

/**
 * Loads an Act the actor is about to change. Admins may change any Act in any state; the owning
 * account only while the Act is Registered and Registration Open is on.
 */
export async function loadChangeableAct(actor: Actor, db: Db, actId: string): Promise<ActRow> {
	if (actor.kind === 'anonymous') throw new DomainError('not_permitted');

	const [act] = await db.select().from(acts).where(eq(acts.id, actId));
	const isAdmin = actor.role === 'admin';
	if (!act || (!isAdmin && act.ownerId !== actor.userId)) throw new DomainError('not_permitted');

	if (!isAdmin) {
		const block = ownerChangeBlock(act.status, await isRegistrationOpen(db));
		if (block) throw new DomainError(block);
	}

	return act;
}

/** Replaces every detail of an Act, including its Performers. Its Stage Number and status are untouched. */
export async function editAct(
	actor: Actor,
	db: Db,
	actId: string,
	input: ActDetailsInput
): Promise<Act> {
	await loadChangeableAct(actor, db, actId);
	const { performers: performerNames, ...details } = parseActDetails(input);

	return db.transaction(async (tx) => {
		const [act] = await tx.update(acts).set(details).where(eq(acts.id, actId)).returning();

		await tx.delete(performers).where(eq(performers.actId, actId));
		if (performerNames.length > 0) {
			await tx
				.insert(performers)
				.values(performerNames.map((name, position) => ({ ...name, actId, position })));
		}

		return { ...act, performers: performerNames };
	});
}

/** Marks an Act Withdrawn, keeping its Stage Number reserved. Withdrawing a Withdrawn Act changes nothing. */
export async function withdrawAct(actor: Actor, db: Db, actId: string): Promise<void> {
	const act = await loadChangeableAct(actor, db, actId);
	if (act.status === 'withdrawn') return;

	await db
		.update(acts)
		.set({ status: 'withdrawn', withdrawnAt: new Date() })
		.where(eq(acts.id, actId));
}

/** The actor's current (non-Withdrawn) Act, or null when they have none. */
export async function getMyAct(actor: Actor, db: Db): Promise<Act | null> {
	if (actor.kind === 'anonymous') throw new DomainError('not_permitted');

	const [act] = await db
		.select()
		.from(acts)
		.where(and(eq(acts.ownerId, actor.userId), ne(acts.status, 'withdrawn')));

	return act ? withPerformers(db, act) : null;
}
