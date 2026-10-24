import { describe, expect, it } from 'vitest';
import {
	actMoves,
	actStatuses,
	planMove,
	scorecardRefusal,
	transitions
} from './act-transitions.ts';

const now = new Date('2026-11-01T18:00:00Z');

const legal = [
	['checkIn', 'registered'],
	['undoCheckIn', 'checked_in'],
	['sendToBack', 'checked_in'],
	['markPerformed', 'checked_in'],
	['undoPerformed', 'performed'],
	['withdraw', 'registered'],
	['withdraw', 'checked_in'],
	['withdraw', 'performed'],
	['withdraw', 'withdrawn'],
	['restore', 'withdrawn']
] as const;

describe('the Act transition table', () => {
	it.each(legal)('allows %s from %s', (move, from) => {
		expect(planMove(move, from, now)).not.toBeNull();
	});

	it('rejects every move and state pair that is not listed', () => {
		for (const move of actMoves) {
			for (const status of actStatuses) {
				const listed = legal.some(([m, s]) => m === move && s === status);
				expect(planMove(move, status, now) === null, `${move} from ${status}`).toBe(!listed);
			}
		}
	});

	it('says who may make each move', () => {
		expect(Object.fromEntries(actMoves.map((move) => [move, transitions[move].actor]))).toEqual({
			checkIn: 'staff',
			undoCheckIn: 'staff',
			sendToBack: 'staff',
			markPerformed: 'staff',
			undoPerformed: 'staff',
			withdraw: 'owner-or-admin',
			restore: 'admin'
		});
	});

	it('checks in with check-in and queue times', () => {
		expect(planMove('checkIn', 'registered', now)).toEqual({
			status: 'checked_in',
			checkedInAt: now,
			queuedAt: now
		});
	});

	it('clears check-in and queue times on undo check-in', () => {
		expect(planMove('undoCheckIn', 'checked_in', now)).toEqual({
			status: 'registered',
			checkedInAt: null,
			queuedAt: null
		});
	});

	it('resets only the queue time on send to back', () => {
		expect(planMove('sendToBack', 'checked_in', now)).toEqual({ queuedAt: now });
	});

	it('keeps the queue time when performed, and when undoing performed', () => {
		expect(planMove('markPerformed', 'checked_in', now)).toEqual({
			status: 'performed',
			performedAt: now
		});
		expect(planMove('undoPerformed', 'performed', now)).toEqual({
			status: 'checked_in',
			performedAt: null
		});
	});

	it('withdraws keeping the other times, and withdrawing a Withdrawn Act changes nothing', () => {
		expect(planMove('withdraw', 'checked_in', now)).toEqual({
			status: 'withdrawn',
			withdrawnAt: now
		});
		expect(planMove('withdraw', 'withdrawn', now)).toEqual({});
	});

	it('restores a never-Performed Act to Registered clearing every timestamp', () => {
		expect(planMove('restore', 'withdrawn', now, null)).toEqual({
			status: 'registered',
			withdrawnAt: null,
			checkedInAt: null,
			queuedAt: null,
			performedAt: null
		});
	});

	it('restores a once-Performed Act to Performed, keeping its times and clearing the withdrawn time', () => {
		const performedAt = new Date('2026-11-01T17:00:00Z');
		expect(planMove('restore', 'withdrawn', now, performedAt)).toEqual({
			status: 'performed',
			withdrawnAt: null
		});
	});
});

describe('the Scorecard guards', () => {
	const unscored = { hasScorecards: false, onStageActScored: false };
	const scored = { hasScorecards: true, onStageActScored: false };

	it('refuses undo check-in and Send to Back for a scored Act', () => {
		expect(scorecardRefusal('undoCheckIn', 'checked_in', scored)).toMatch(/already been scored/);
		expect(scorecardRefusal('sendToBack', 'checked_in', scored)).toMatch(/already been scored/);
	});

	it('refuses withdrawing a scored Act that has not Performed, telling the Admin the fix', () => {
		expect(scorecardRefusal('withdraw', 'checked_in', scored)).toMatch(/Performed first/);
		expect(scorecardRefusal('withdraw', 'performed', scored)).toBeNull();
	});

	it('refuses undo Performed while the On Stage Act is scored', () => {
		const stageScored = { hasScorecards: true, onStageActScored: true };
		expect(scorecardRefusal('undoPerformed', 'performed', stageScored)).toMatch(
			/mark the On Stage Act Performed first/
		);
		expect(scorecardRefusal('undoPerformed', 'performed', scored)).toBeNull();
	});

	it('allows every move when nothing is scored', () => {
		for (const move of actMoves) {
			for (const status of actStatuses) {
				expect(scorecardRefusal(move, status, unscored), `${move} from ${status}`).toBeNull();
			}
		}
	});

	it('leaves the other moves alone for a scored Act', () => {
		for (const move of ['checkIn', 'markPerformed', 'restore'] as const) {
			expect(scorecardRefusal(move, 'checked_in', scored)).toBeNull();
		}
	});
});
