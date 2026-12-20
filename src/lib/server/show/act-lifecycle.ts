import { and, eq, notExists, notInArray, sql } from 'drizzle-orm';
import type { Db, Tx } from '../db/client.ts';
import { acts, scorecards } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { readStage } from './stage.ts';
import { loadChangeableAct, isSecondActiveAct } from './acts.ts';
import {
	neededScorecardFact,
	planMove,
	transitions,
	type ActMove,
	type ScorecardFacts
} from './act-transitions.ts';
import type { ActStatus } from './act-transitions.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';

export type { ActMove } from './act-transitions.ts';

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
 * returns nothing: the caller reads the Act back through the view its audience may see. `options.now` replaces the clock for every timestamp the
 * move sets; it is for tests and is never exposed to callers outside the server.
 */
export async function moveAct(
	actor: Actor,
	db: Db,
	actId: string,
	move: ActMove,
	{ now = new Date() }: { now?: Date } = {}
): Promise<void> {
	const { actor: allowed, message } = transitions[move];
	if (allowed !== 'owner-or-admin') assertCanEnter(actor, allowed);

	try {
		await db.transaction(async (tx) => {
			await lockActLifecycle(tx);

			const act =
				allowed === 'owner-or-admin'
					? await loadChangeableAct(actor, tx, actId)
					: (await tx.select().from(acts).where(eq(acts.id, actId)))[0];
			if (!act) throw new DomainError('invalid_act_state', message);

			const plan = planMove(move, act, now, await loadScorecardFact(tx, move, act));
			if ('refusal' in plan) throw new DomainError('invalid_act_state', plan.refusal);
			const { change } = plan;

			if (Object.keys(change).length === 0) return;

			await tx.update(acts).set(change).where(eq(acts.id, actId));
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

/** How to load each Scorecard fact a guard can declare, under the lifecycle lock. */
const scorecardFacts: Record<
	NonNullable<ReturnType<typeof neededScorecardFact>>,
	(tx: Tx, act: { id: string }) => Promise<boolean>
> = {
	thisAct: (tx, act) => hasScorecard(tx, act.id),
	onStageAct: async (tx) => {
		const onStageId = (await readStage(tx)).onStage?.id;
		return !!onStageId && (await hasScorecard(tx, onStageId));
	}
};

/** Loads only the Scorecard fact the move's guard declares. */
async function loadScorecardFact(
	tx: Tx,
	move: ActMove,
	act: { id: string; status: ActStatus }
): Promise<ScorecardFacts> {
	const checks = neededScorecardFact(move, act.status);
	return checks ? { [checks]: await scorecardFacts[checks](tx, act) } : {};
}

/**
 * Withdraws every Act an account owns that has not Performed and has no Scorecard, setting their
 * withdrawn time as a single withdraw does. A scored Act that has not Performed is left active
 * (the Scorecard invariant forbids withdrawing it); the caller still detaches it. Runs in the
 * caller's transaction (account deletion), so it takes no actor and makes no permission check.
 * Withdrawn and Performed Acts are left as they are. Takes the
 * lifecycle lock (re-entrant within the transaction) so it is serialised with moves and Scorecard
 * recording; the caller must not hold the Categories lock.
 */
export async function bulkWithdrawForAccount(
	tx: Tx,
	userId: string,
	{ now = new Date() }: { now?: Date } = {}
): Promise<void> {
	await lockActLifecycle(tx);
	await tx
		.update(acts)
		.set({ status: 'withdrawn', withdrawnAt: now })
		.where(
			and(
				eq(acts.ownerId, userId),
				notInArray(acts.status, ['withdrawn', 'performed']),
				notExists(
					tx
						.select({ one: sql`1` })
						.from(scorecards)
						.where(eq(scorecards.actId, acts.id))
				)
			)
		);
}
