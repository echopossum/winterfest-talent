import { describe, expect, it } from 'vitest';
import { selectAct, statusLabels, type SelectableAct } from './selection.ts';

const act = (id: string, status: SelectableAct['status']): SelectableAct => ({ id, status });

const justPerformed = act('a', 'justPerformed');
const onStage = act('b', 'onStage');
const older = act('c', 'performed');

const list = (acts: SelectableAct[], defaultActId: string | null) => ({ acts, defaultActId });

describe('selectAct', () => {
	it('puts the default on screen when nothing is on screen', () => {
		const view = selectAct({
			...list([justPerformed, onStage], 'a'),
			selectedId: null,
			lastSeen: null
		});

		expect(view.selected).toEqual(justPerformed);
		expect(view.notice).toBeNull();
		expect(view.caughtUp).toBe(false);
	});

	it('keeps the Act on screen whatever the default does, and points a notice at the default', () => {
		const view = selectAct({
			...list([justPerformed, onStage], 'a'),
			selectedId: 'c',
			lastSeen: older
		});

		expect(view.selected).toEqual(older);
		expect(view.notice).toEqual({ act: justPerformed, kind: 'justPerformed' });
	});

	it('has no notice when the Act on screen is the default', () => {
		const view = selectAct({
			...list([onStage], 'b'),
			selectedId: 'b',
			lastSeen: onStage
		});

		expect(view.notice).toBeNull();
	});

	it('says whether the notice is for the On Stage Act', () => {
		const view = selectAct({
			...list([onStage, older], 'b'),
			selectedId: 'c',
			lastSeen: older
		});

		expect(view.notice).toEqual({ act: onStage, kind: 'onStage' });
	});

	it('keeps A selected while A is marked Performed and B goes On Stage, then notices B', () => {
		// A on screen as the On Stage default.
		const first = selectAct({
			...list([act('a', 'onStage')], 'a'),
			selectedId: null,
			lastSeen: null
		});
		expect(first.selected?.id).toBe('a');

		// A is marked Performed and B goes On Stage: A becomes the default again, still on screen.
		const second = selectAct({
			...list([act('a', 'justPerformed'), act('b', 'onStage')], 'a'),
			selectedId: 'a',
			lastSeen: first.selected
		});
		expect(second.selected?.id).toBe('a');
		expect(second.notice).toBeNull();

		// B is marked Performed: B is Just Performed and the default, A stays on screen.
		const third = selectAct({
			...list([act('b', 'justPerformed'), act('a', 'performed')], 'b'),
			selectedId: 'a',
			lastSeen: second.selected
		});
		expect(third.selected?.id).toBe('a');
		expect(third.notice).toEqual({ act: act('b', 'justPerformed'), kind: 'justPerformed' });
	});

	it('keeps showing an Act on screen that a refresh no longer lists, from its last-seen copy', () => {
		const view = selectAct({
			...list([onStage], 'b'),
			selectedId: 'a',
			lastSeen: justPerformed
		});

		expect(view.selected).toEqual(justPerformed);
		expect(view.options).toEqual([justPerformed, onStage]);
	});

	it('shows nothing for an Act on screen that is neither listed nor last seen', () => {
		const view = selectAct({ ...list([onStage], 'b'), selectedId: 'x', lastSeen: justPerformed });

		expect(view.selected).toBeNull();
	});

	it('lists the scorable Acts as the options when the on-screen Act is among them', () => {
		const view = selectAct({
			...list([justPerformed, older], 'a'),
			selectedId: 'a',
			lastSeen: justPerformed
		});

		expect(view.options).toEqual([justPerformed, older]);
	});

	it('is caught up with nothing on screen and no default, listing the earlier Acts', () => {
		const view = selectAct({ ...list([older], null), selectedId: null, lastSeen: null });

		expect(view.selected).toBeNull();
		expect(view.caughtUp).toBe(true);
		expect(view.unscored).toEqual([older]);
	});

	it('is caught up with nothing unscored when there are no earlier Acts', () => {
		const view = selectAct({ ...list([], null), selectedId: null, lastSeen: null });

		expect(view.caughtUp).toBe(true);
		expect(view.unscored).toEqual([]);
	});

	it('is not caught up while an Act is on screen', () => {
		const view = selectAct({ ...list([older], null), selectedId: 'c', lastSeen: older });

		expect(view.caughtUp).toBe(false);
		expect(view.notice).toBeNull();
	});
});

describe('statusLabels', () => {
	it('words each status the same everywhere it is shown', () => {
		expect(statusLabels).toEqual({
			justPerformed: 'Just Performed',
			onStage: 'On Stage',
			performed: 'Performed'
		});
	});
});
