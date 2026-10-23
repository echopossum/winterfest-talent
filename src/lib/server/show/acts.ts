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
function isSecondActiveAct(e: unknown): boolean {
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

/** The actor's current (non-Withdrawn) Act, or null when they have none. */
export async function getMyAct(actor: Actor, db: Db): Promise<Act | null> {
	if (actor.kind === 'anonymous') throw new DomainError('not_permitted');

	const [act] = await db
		.select()
		.from(acts)
		.where(and(eq(acts.ownerId, actor.userId), ne(acts.status, 'withdrawn')));

	return act ? withPerformers(db, act) : null;
}
