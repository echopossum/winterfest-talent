import { describe, expect, it } from 'vitest';
import { scorableStatusLabels, type ScorableStatus } from './act-display.ts';
import { selectAct } from './judging-selection.ts';

type A = { id: string; status: ScorableStatus };
const act = (id: string, status: ScorableStatus): A => ({ id, status });

const justPerformed = act('a', 'justPerformed');
const onStage = act('b', 'onStage');
const older = act('c', 'performed');

const list = (acts: A[], defaultActId: string | null) => ({ acts, defaultActId, exclude: [] });

describe('selectAct', () => {
	it('puts the default on screen when nothing is on screen', () => {
		const view = selectAct({ ...list([justPerformed, onStage], 'a'), onScreen: null });

		expect(view.selected).toEqual(justPerformed);
		expect(view.notice).toBeNull();
		expect(view.caughtUp).toBe(false);
	});

	it('keeps the Act on screen whatever the default does, and points a notice at the default', () => {
		const view = selectAct({ ...list([justPerformed, onStage, older], 'a'), onScreen: older });

		expect(view.selected).toEqual(older);
		expect(view.notice).toEqual({ act: justPerformed });
	});

	it('has no notice when the Act on screen is the default', () => {
		const view = selectAct({ ...list([onStage], 'b'), onScreen: onStage });

		expect(view.notice).toBeNull();
	});

	it('shows the fresh listed copy of the Act on screen', () => {
		const view = selectAct({
			...list([act('a', 'performed')], null),
			onScreen: act('a', 'justPerformed')
		});

		expect(view.selected).toEqual(act('a', 'performed'));
	});

	it('keeps A selected while A is marked Performed and B goes On Stage, then notices B', () => {
		const first = selectAct({ ...list([act('a', 'onStage')], 'a'), onScreen: null });
		expect(first.selected?.id).toBe('a');

		const second = selectAct({
			...list([act('a', 'justPerformed'), act('b', 'onStage')], 'a'),
			onScreen: first.selected
		});
		expect(second.selected?.id).toBe('a');
		expect(second.notice).toBeNull();

		const third = selectAct({
			...list([act('b', 'justPerformed'), act('a', 'performed')], 'b'),
			onScreen: second.selected
		});
		expect(third.selected?.id).toBe('a');
		expect(third.notice).toEqual({ act: act('b', 'justPerformed') });
	});

	it('keeps showing an Act on screen that a refresh no longer lists, from the held copy', () => {
		const view = selectAct({ ...list([onStage], 'b'), onScreen: justPerformed });

		expect(view.selected).toEqual(justPerformed);
		expect(view.options).toEqual([justPerformed, onStage]);
	});

	it('lists the scorable Acts as the options when the on-screen Act is among them', () => {
		const view = selectAct({ ...list([justPerformed, older], 'a'), onScreen: justPerformed });

		expect(view.options).toEqual([justPerformed, older]);
	});

	it('is caught up with nothing on screen and no default, listing the earlier Acts', () => {
		const view = selectAct({ ...list([older], null), onScreen: null });

		expect(view.selected).toBeNull();
		expect(view.caughtUp).toBe(true);
		expect(view.scorable).toEqual([older]);
		expect(view.options).toEqual([older]);
	});

	it('is caught up with nothing scorable when there are no earlier Acts', () => {
		const view = selectAct({ ...list([], null), onScreen: null });

		expect(view.caughtUp).toBe(true);
		expect(view.scorable).toEqual([]);
	});

	it('is not caught up while an Act is on screen', () => {
		const view = selectAct({ ...list([older], null), onScreen: older });

		expect(view.caughtUp).toBe(false);
		expect(view.notice).toBeNull();
	});

	describe('Acts this page just submitted', () => {
		it('does not put the submitted Act back on screen from a list that still holds it', () => {
			const view = selectAct({
				acts: [justPerformed, onStage],
				defaultActId: 'a',
				exclude: ['a'],
				onScreen: null
			});

			expect(view.selected).toEqual(onStage);
			expect(view.scorable).toEqual([onStage]);
		});

		it('is caught up when the only listed default was just submitted', () => {
			const view = selectAct({
				acts: [onStage, older],
				defaultActId: 'b',
				exclude: ['b'],
				onScreen: null
			});

			expect(view.selected).toBeNull();
			expect(view.caughtUp).toBe(true);
			expect(view.scorable).toEqual([older]);
		});

		it('takes over the default again once the list drops the submitted Act', () => {
			const view = selectAct({
				acts: [onStage],
				defaultActId: 'b',
				exclude: ['a'],
				onScreen: null
			});

			expect(view.selected).toEqual(onStage);
		});
	});
});

describe('scorableStatusLabels', () => {
	it('words each status the same everywhere it is shown', () => {
		expect(scorableStatusLabels).toEqual({
			justPerformed: 'Just Performed',
			onStage: 'On Stage',
			performed: 'Performed'
		});
	});
});
