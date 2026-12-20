// The Act transition table: pure data and a pure planner, no database. `moveAct` applies it.

import type { ActStatus } from '../../act-display.ts';

export { actStatuses, type ActStatus } from '../../act-display.ts';

export const actMoves = [
	'checkIn',
	'undoCheckIn',
	'sendToBack',
	'markPerformed',
	'undoPerformed',
	'withdraw',
	'restore'
] as const;
export type ActMove = (typeof actMoves)[number];

/** Who may make a move: staff (and Admins), an Admin, or the owning Lead Performer or an Admin. */
export type MoveActor = 'staff' | 'admin' | 'owner-or-admin';

type Timestamps = {
	checkedInAt?: Date | null;
	queuedAt?: Date | null;
	performedAt?: Date | null;
	withdrawnAt?: Date | null;
};

/** The columns a move writes: the new status (omitted when it stays) and the timestamps it sets or clears. */
export type MoveChange = Timestamps & { status?: ActStatus };

/** What Restore returns a Withdrawn Act to. */
export type RestoreOutcome = 'performed' | 'registered';

const alreadyScored = 'This Act has already been scored, so it must stay in the Running Order.';

/**
 * A Scorecard guard on a move: the invariant "an Act with Scorecards is always On Stage, Performed,
 * or Withdrawn" refuses the move when the Act it checks has any Scorecard.
 */
export type ScorecardGuard = {
	/**
	 * Whose Scorecards: the Act being moved, or the On Stage Act. (A move guarded by the On Stage
	 * Act needs no "other than the Act being moved" exception: undo Performed moves a Performed Act,
	 * and a Performed Act can't be On Stage.)
	 */
	checks: 'thisAct' | 'onStageAct';
	/** The `invalid_act_state` message when the guard refuses. */
	message: string;
	/** The states the guard applies from; every state when omitted. */
	appliesFrom?: readonly ActStatus[];
};

/** The Scorecard facts the planner is given, keyed by what a guard `checks`: whether those Acts are scored. */
export type ScorecardFacts = Partial<Record<ScorecardGuard['checks'], boolean>>;

type Transition = {
	from: readonly ActStatus[];
	actor: MoveActor;
	/** The `invalid_act_state` message when the Act is not in a `from` state. */
	message: string;
	/** What the move writes. Timestamps it does not mention are kept. */
	change: (now: Date, performedAt: Date | null) => MoveChange;
	/** For Restore only: what the move returns an Act to, read by `change` and `restoreOutcome`. */
	restoresTo?: (performedAt: Date | null) => RestoreOutcome;
	/** States in which the move succeeds without changing anything. */
	noopFrom?: readonly ActStatus[];
	guard?: ScorecardGuard;
};

export const transitions: Record<ActMove, Transition> = {
	checkIn: {
		from: ['registered'],
		actor: 'staff',
		message: 'This Act cannot be checked in.',
		change: (now) => ({ status: 'checked_in', checkedInAt: now, queuedAt: now })
	},
	undoCheckIn: {
		from: ['checked_in'],
		actor: 'staff',
		message: 'This Act is not Checked In.',
		guard: {
			checks: 'thisAct',
			message: alreadyScored
		},
		change: () => ({ status: 'registered', checkedInAt: null, queuedAt: null })
	},
	sendToBack: {
		from: ['checked_in'],
		actor: 'staff',
		message: 'This Act is not in the Running Order.',
		guard: {
			checks: 'thisAct',
			message: alreadyScored
		},
		change: (now) => ({ queuedAt: now })
	},
	markPerformed: {
		from: ['checked_in'],
		actor: 'staff',
		message: 'This Act is not in the Running Order.',
		change: (now) => ({ status: 'performed', performedAt: now })
	},
	undoPerformed: {
		from: ['performed'],
		actor: 'staff',
		message: 'This Act has not performed.',
		guard: {
			checks: 'onStageAct',
			message: 'The On Stage Act has been scored; mark the On Stage Act Performed first.'
		},
		change: () => ({ status: 'checked_in', performedAt: null })
	},
	withdraw: {
		from: ['registered', 'checked_in', 'performed'],
		noopFrom: ['withdrawn'],
		actor: 'owner-or-admin',
		message: 'This Act cannot be withdrawn.',
		guard: {
			checks: 'thisAct',
			message: 'This Act has been scored; mark it Performed first.',
			appliesFrom: ['registered', 'checked_in']
		},
		change: (now) => ({ status: 'withdrawn', withdrawnAt: now })
	},
	restore: {
		from: ['withdrawn'],
		actor: 'admin',
		message: 'This Act is not Withdrawn.',
		// An Act that Performed returns to Performed with every time kept; any other goes back
		// through check-in rather than jumping into a Running Order that has moved on.
		restoresTo: (performedAt) => (performedAt ? 'performed' : 'registered'),
		change: (_now, performedAt) =>
			transitions.restore.restoresTo!(performedAt) === 'performed'
				? { status: 'performed', withdrawnAt: null }
				: {
						status: 'registered',
						withdrawnAt: null,
						checkedInAt: null,
						queuedAt: null,
						performedAt: null
					}
	}
};

/** The outcome of planning a move: the change to write (`{}` for a no-op), or why it is refused. */
export type MovePlan = { change: MoveChange } | { refusal: string };

/** The Act fields a move is planned from. */
export type PlannedAct = { status: ActStatus; performedAt: Date | null };

/** Whose Scorecards `move` needs to know about for an Act in `status`, or null when it needs none. */
export function neededScorecardFact(
	move: ActMove,
	status: ActStatus
): ScorecardGuard['checks'] | null {
	const guard = transitions[move].guard;
	if (!guard || !transitions[move].from.includes(status)) return null;
	if (guard.appliesFrom && !guard.appliesFrom.includes(status)) return null;
	return guard.checks;
}

/**
 * Plans `move` for an Act: the change to write, or the refusal message (wrong state first, then
 * the row's Scorecard guard).
 */
export function planMove(
	move: ActMove,
	act: PlannedAct,
	now: Date,
	facts: ScorecardFacts = {}
): MovePlan {
	const transition = transitions[move];
	if (transition.noopFrom?.includes(act.status)) return { change: {} };
	if (!transition.from.includes(act.status)) return { refusal: transition.message };
	const checks = neededScorecardFact(move, act.status);
	if (checks) {
		const scored = facts[checks];
		if (scored === undefined)
			throw new Error(`planMove(${move}) needs the ${checks} Scorecard fact`);
		if (scored) return { refusal: transition.guard!.message };
	}
	return { change: transition.change(now, act.performedAt) };
}

/**
 * What Restore would return a Withdrawn Act to, read from the restore row; null for an Act that
 * isn't Withdrawn.
 */
export function restoreOutcome(act: PlannedAct): RestoreOutcome | null {
	return act.status === 'withdrawn' ? transitions.restore.restoresTo!(act.performedAt) : null;
}
