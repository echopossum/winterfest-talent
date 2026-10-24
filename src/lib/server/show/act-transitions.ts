// The Act transition table: pure data and a pure planner, no database. `moveAct` applies it.

export const actStatuses = ['registered', 'checked_in', 'performed', 'withdrawn'] as const;
export type ActStatus = (typeof actStatuses)[number];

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

type Transition = {
	from: readonly ActStatus[];
	actor: MoveActor;
	/** The `invalid_act_state` message when the Act is not in a `from` state. */
	message: string;
	/** What the move writes. Timestamps it does not mention are kept. */
	change: (now: Date, performedAt: Date | null) => MoveChange;
	/** States in which the move succeeds without changing anything. */
	noopFrom?: readonly ActStatus[];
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
		change: () => ({ status: 'registered', checkedInAt: null, queuedAt: null })
	},
	sendToBack: {
		from: ['checked_in'],
		actor: 'staff',
		message: 'This Act is not in the Running Order.',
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
		change: () => ({ status: 'checked_in', performedAt: null })
	},
	withdraw: {
		from: ['registered', 'checked_in', 'performed'],
		noopFrom: ['withdrawn'],
		actor: 'owner-or-admin',
		message: 'This Act cannot be withdrawn.',
		change: (now) => ({ status: 'withdrawn', withdrawnAt: now })
	},
	restore: {
		from: ['withdrawn'],
		actor: 'admin',
		message: 'This Act is not Withdrawn.',
		// An Act that Performed returns to Performed with every time kept; any other goes back
		// through check-in rather than jumping into a Running Order that has moved on.
		change: (_now, performedAt) =>
			performedAt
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

/** What `move` writes to an Act in `status`: null when the move is not allowed there, `{}` for a no-op. */
export function planMove(
	move: ActMove,
	status: ActStatus,
	now: Date,
	performedAt: Date | null = null
): MoveChange | null {
	const transition = transitions[move];
	if (transition.noopFrom?.includes(status)) return {};
	if (!transition.from.includes(status)) return null;
	return transition.change(now, performedAt);
}

/** What the Scorecard guards need to know about the Act and the show. */
export type ScorecardFacts = {
	/** The Act being moved has any Scorecard. */
	hasScorecards: boolean;
	/** The current On Stage Act (not the Act being moved) has any Scorecard. */
	onStageActScored: boolean;
};

/**
 * The invariant "an Act with Scorecards is always On Stage, Performed, or Withdrawn": the reason a
 * move is refused because it would strand a Scorecard, or null when it would not.
 */
export function scorecardRefusal(
	move: ActMove,
	status: ActStatus,
	{ hasScorecards, onStageActScored }: ScorecardFacts
): string | null {
	switch (move) {
		case 'undoCheckIn':
		case 'sendToBack':
			return hasScorecards
				? 'This Act has already been scored, so it must stay in the Running Order.'
				: null;
		case 'undoPerformed':
			return onStageActScored
				? 'The On Stage Act has been scored; mark the On Stage Act Performed first.'
				: null;
		case 'withdraw':
			return hasScorecards && status !== 'performed' && status !== 'withdrawn'
				? 'This Act has been scored; mark it Performed first.'
				: null;
		default:
			return null;
	}
}
