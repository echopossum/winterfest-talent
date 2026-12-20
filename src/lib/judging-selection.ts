import type { ScorableStatus } from './act-display.ts';

export type SelectableAct = { id: string; status: ScorableStatus };

export type SelectionView<A extends SelectableAct> = {
	/** The Act on screen, or null. */
	selected: A | null;
	/** Offers a switch to the default Act when it is not the Act on screen. */
	notice: { act: A } | null;
	/** Nothing is on screen and there is no default. */
	caughtUp: boolean;
	/** Every listed Act, bar those just submitted; when caught up, only the earlier Performed Acts. */
	scorable: A[];
	/** The Act list: the listed Acts, plus the on-screen Act if a refresh no longer lists it. */
	options: A[];
};

/**
 * What the Judging page shows. An Act on screen stays until the Judge submits or picks another,
 * whatever the default does; with nothing on screen the default goes on screen.
 *
 * `onScreen` is the page's held copy of the Act on screen. The fresh listed copy wins when there
 * is one. `exclude` holds the Acts this page just submitted: a refresh may still list them (and
 * still name one as the default), so they are ignored until the list drops them.
 */
export function selectAct<A extends SelectableAct>({
	acts,
	defaultActId,
	exclude,
	onScreen
}: {
	acts: A[];
	defaultActId: string | null;
	exclude: readonly string[];
	onScreen: A | null;
}): SelectionView<A> {
	const listed = acts.filter((a) => !exclude.includes(a.id));
	// A stale default that was just submitted gives way to the next Act the Judge is expected to score.
	const defaultAct =
		listed.find((a) => a.id === defaultActId) ?? listed.find((a) => a.status !== 'performed');

	const selected = onScreen ? (listed.find((a) => a.id === onScreen.id) ?? onScreen) : defaultAct;

	return {
		selected: selected ?? null,
		notice: defaultAct && defaultAct.id !== selected?.id ? { act: defaultAct } : null,
		caughtUp: !selected,
		scorable: listed,
		options: selected && !listed.includes(selected) ? [selected, ...listed] : listed
	};
}
