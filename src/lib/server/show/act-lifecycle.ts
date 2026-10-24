import { and, eq, ne, notInArray, sql } from 'drizzle-orm';
import type { Db, Tx } from '../db/client.ts';
import { acts, scorecards } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { runningOrder, withPerformers, type Act } from './act-queries.ts';
import { loadChangeableAct, isSecondActiveAct, requireMyActId } from './acts.ts';
import {
	planMove,
	scorecardRefusal,
	transitions,
	type ActMove,
	type ScorecardFacts
} from './act-transitions.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';

export type { ActMove } from './act-transitions.ts';

/** The one definition of "not Withdrawn", for every query that needs it. */
export const notWithdrawn = ne(acts.status, 'withdrawn');

const actLifecycleLockKey = 7302;

/**
 * Serializes every Act move, and every Scorecard recording, show-wide, because who is On Stage is
 * derived from all Checked In Acts. Held until the transaction ends.
 *
 * Lock order, everywhere both are taken: this lock (7302) first, then the Categories lock (7301).
 */
export async function lockActLifecycle(tx: Tx): Promise<void> {
	await tx.execute(sql`select pg_advisory_xact_lock(${actLifecycleLockKey})`);
}

/**
 * Moves an Act by a named move, if the actor may make it and the Act is in the right state, and
 * returns the Act with its Performers. `options.now` replaces the clock for every timestamp the
 * move sets; it is for tests and is never exposed to callers outside the server.
 */
export async function moveAct(
	actor: Actor,
	db: Db,
	actId: string,
	move: ActMove,
	{ now = new Date() }: { now?: Date } = {}
): Promise<Act> {
	const { actor: allowed, message } = transitions[move];
	if (allowed !== 'owner-or-admin') assertCanEnter(actor, allowed);

	try {
		return await db.transaction(async (tx) => {
			await lockActLifecycle(tx);

			const act =
				allowed === 'owner-or-admin'
					? await loadChangeableAct(actor, tx, actId)
					: (await tx.select().from(acts).where(eq(acts.id, actId)))[0];
			const change = act && planMove(move, act.status, now, act.performedAt);
			if (!act || !change) throw new DomainError('invalid_act_state', message);

			const refusal = scorecardRefusal(
				move,
				act.status,
				await loadScorecardFacts(tx, move, act.id)
			);
			if (refusal) throw new DomainError('invalid_act_state', refusal);

			if (Object.keys(change).length === 0) return (await withPerformers(tx, [act]))[0];

			const [moved] = await tx.update(acts).set(change).where(eq(acts.id, actId)).returning();
			return (await withPerformers(tx, [moved]))[0];
		});
	} catch (e) {
		if (move === 'restore' && isSecondActiveAct(e)) {
			throw new DomainError(
				'already_has_act',
				'This account already has another Act, so this one cannot be restored.'
			);
		}
		throw e;
	}
}

const hasScorecard = async (tx: Tx, actId: string) =>
	(
		await tx
			.select({ id: scorecards.id })
			.from(scorecards)
			.where(eq(scorecards.actId, actId))
			.limit(1)
	).length > 0;

/** The Scorecard facts the guards for `move` need, read under the lifecycle lock. */
async function loadScorecardFacts(tx: Tx, move: ActMove, actId: string): Promise<ScorecardFacts> {
	const guarded = ['undoCheckIn', 'sendToBack', 'withdraw'].includes(move);
	let onStageActScored = false;
	if (move === 'undoPerformed') {
		const [onStage] = await tx
			.select({ id: acts.id })
			.from(acts)
			.where(runningOrder.where)
			.orderBy(...runningOrder.orderBy)
			.limit(1);
		onStageActScored = !!onStage && onStage.id !== actId && (await hasScorecard(tx, onStage.id));
	}
	return { hasScorecards: guarded && (await hasScorecard(tx, actId)), onStageActScored };
}

/** Marks an Act Withdrawn, keeping its Stage Number reserved. Withdrawing a Withdrawn Act changes nothing. */
export async function withdrawAct(actor: Actor, db: Db, actId: string): Promise<void> {
	await moveAct(actor, db, actId, 'withdraw');
}

/**
 * Withdraws every Act an account owns that has not Performed, setting their withdrawn time as a
 * single withdraw does. Runs in the caller's transaction (account deletion), so it takes no actor
 * and makes no permission check. Withdrawn and Performed Acts are left as they are.
 */
export async function bulkWithdrawForAccount(
	tx: Tx,
	userId: string,
	{ now = new Date() }: { now?: Date } = {}
): Promise<void> {
	await tx
		.update(acts)
		.set({ status: 'withdrawn', withdrawnAt: now })
		.where(and(eq(acts.ownerId, userId), notInArray(acts.status, ['withdrawn', 'performed'])));
}

/** Withdraws the actor's own current Act (see `withdrawAct`). */
export async function withdrawMyAct(actor: Actor, db: Db): Promise<void> {
	await withdrawAct(actor, db, await requireMyActId(actor, db));
}
