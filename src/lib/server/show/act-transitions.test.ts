import { describe, expect, it } from 'vitest';
import {
	type ActStatus,
	type MovePlan,
	actMoves,
	actStatuses,
	planMove,
	restoreOutcome,
	neededScorecardFact,
	transitions
} from './act-transitions.ts';

const now = new Date('2026-11-01T18:00:00Z');
const act = (status: ActStatus, performedAt: Date | null = null) => ({ status, performedAt });
const changeOf = (plan: MovePlan) => ('change' in plan ? plan.change : null);
const refusalOf = (plan: MovePlan) => ('refusal' in plan ? plan.refusal : null);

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
		expect(changeOf(planMove(move, act(from), now))).not.toBeNull();
	});

	it('rejects every move and state pair that is not listed', () => {
		for (const move of actMoves) {
			for (const status of actStatuses) {
				const listed = legal.some(([m, s]) => m === move && s === status);
				expect(changeOf(planMove(move, act(status), now)) === null, `${move} from ${status}`).toBe(
					!listed
				);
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
		expect(changeOf(planMove('checkIn', act('registered'), now))).toEqual({
			status: 'checked_in',
			checkedInAt: now,
			queuedAt: now
		});
	});

	it('clears check-in and queue times on undo check-in', () => {
		expect(changeOf(planMove('undoCheckIn', act('checked_in'), now))).toEqual({
			status: 'registered',
			checkedInAt: null,
			queuedAt: null
		});
	});

	it('resets only the queue time on send to back', () => {
		expect(changeOf(planMove('sendToBack', act('checked_in'), now))).toEqual({ queuedAt: now });
	});

	it('keeps the queue time when performed, and when undoing performed', () => {
		expect(changeOf(planMove('markPerformed', act('checked_in'), now))).toEqual({
			status: 'performed',
			performedAt: now
		});
		expect(changeOf(planMove('undoPerformed', act('performed'), now))).toEqual({
			status: 'checked_in',
			performedAt: null
		});
	});

	it('withdraws keeping the other times, and withdrawing a Withdrawn Act changes nothing', () => {
		expect(changeOf(planMove('withdraw', act('checked_in'), now))).toEqual({
			status: 'withdrawn',
			withdrawnAt: now
		});
		expect(changeOf(planMove('withdraw', act('withdrawn'), now))).toEqual({});
	});

	it('restores a never-Performed Act to Registered clearing every timestamp', () => {
		expect(changeOf(planMove('restore', act('withdrawn', null), now))).toEqual({
			status: 'registered',
			withdrawnAt: null,
			checkedInAt: null,
			queuedAt: null,
			performedAt: null
		});
	});

	it('restores a once-Performed Act to Performed, keeping its times and clearing the withdrawn time', () => {
		const performedAt = new Date('2026-11-01T17:00:00Z');
		expect(changeOf(planMove('restore', act('withdrawn', performedAt), now))).toEqual({
			status: 'performed',
			withdrawnAt: null
		});
	});

	it('says what Restore would return a Withdrawn Act to, and nothing for any other Act', () => {
		expect(restoreOutcome(act('withdrawn', null))).toBe('registered');
		expect(restoreOutcome(act('withdrawn', new Date('2026-11-01T17:00:00Z')))).toBe('performed');
		for (const status of actStatuses.filter((s) => s !== 'withdrawn'))
			expect(restoreOutcome(act(status, new Date('2026-11-01T17:00:00Z')))).toBeNull();
	});

	it.each([
		['checkIn', 'checked_in', 'This Act cannot be checked in.'],
		['undoCheckIn', 'registered', 'This Act is not Checked In.'],
		['sendToBack', 'registered', 'This Act is not in the Running Order.'],
		['markPerformed', 'performed', 'This Act is not in the Running Order.'],
		['undoPerformed', 'checked_in', 'This Act has not performed.'],
		['restore', 'performed', 'This Act is not Withdrawn.']
	] as const)('refuses %s from %s', (move, from, message) => {
		expect(refusalOf(planMove(move, act(from), now))).toBe(message);
	});
});

describe('the Scorecard guards', () => {
	const scored = { thisActScored: true };
	const stageScored = { onStageActScored: true };
	const alreadyScored = 'This Act has already been scored, so it must stay in the Running Order.';

	it('refuses undo check-in and Send to Back for a scored Act, and allows them otherwise', () => {
		for (const move of ['undoCheckIn', 'sendToBack'] as const) {
			expect(refusalOf(planMove(move, act('checked_in'), now, scored))).toBe(alreadyScored);
			expect(
				refusalOf(planMove(move, act('checked_in'), now, { thisActScored: false }))
			).toBeNull();
		}
	});

	it('refuses withdrawing a scored Act that has not Performed, telling the Admin the fix', () => {
		for (const status of ['registered', 'checked_in'] as const) {
			expect(refusalOf(planMove('withdraw', act(status), now, scored))).toBe(
				'This Act has been scored; mark it Performed first.'
			);
			expect(
				refusalOf(planMove('withdraw', act(status), now, { thisActScored: false }))
			).toBeNull();
		}
	});

	it('allows withdrawing a Performed Act with Scorecards, and a Withdrawn Act as a no-op', () => {
		expect(changeOf(planMove('withdraw', act('performed'), now, scored))).toEqual({
			status: 'withdrawn',
			withdrawnAt: now
		});
		expect(changeOf(planMove('withdraw', act('withdrawn'), now, scored))).toEqual({});
	});

	it('refuses undo Performed while the On Stage Act is scored, and allows it otherwise', () => {
		expect(refusalOf(planMove('undoPerformed', act('performed'), now, stageScored))).toBe(
			'The On Stage Act has been scored; mark the On Stage Act Performed first.'
		);
		expect(
			refusalOf(planMove('undoPerformed', act('performed'), now, { onStageActScored: false }))
		).toBeNull();
		// No On Stage Act, or the moved Act itself On Stage: the loader reports no scored On Stage Act.
		expect(refusalOf(planMove('undoPerformed', act('performed'), now, {}))).toBeNull();
	});

	it('refuses with the wrong-state message before consulting a guard', () => {
		expect(refusalOf(planMove('undoCheckIn', act('registered'), now, scored))).toBe(
			'This Act is not Checked In.'
		);
	});

	it('asks for facts only for guarded moves, and only the one the row declares', () => {
		const asked = Object.fromEntries(
			actMoves.map((move) => [
				move,
				actStatuses.map((status) => neededScorecardFact(move, status)).filter(Boolean)
			])
		);
		expect(asked).toEqual({
			checkIn: [],
			undoCheckIn: ['thisAct'],
			sendToBack: ['thisAct'],
			markPerformed: [],
			undoPerformed: ['onStageAct'],
			withdraw: ['thisAct', 'thisAct'],
			restore: []
		});
	});
});
