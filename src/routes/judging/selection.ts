export type ActStatus = 'justPerformed' | 'onStage' | 'performed';

/** The words for each Act status, shared by the Act list, the Act card and the confirm dialog. */
export const statusLabels: Record<ActStatus, string> = {
	justPerformed: 'Just Performed',
	onStage: 'On Stage',
	performed: 'Performed'
};

export type SelectableAct = { id: string; status: ActStatus };

export type SwitchNotice<A extends SelectableAct> = {
	act: A;
	kind: 'justPerformed' | 'onStage';
};

export type SelectionView<A extends SelectableAct> = {
	/** The Act on screen, or null. */
	selected: A | null;
	/** Offers a switch to the default when it is not the Act on screen. */
	notice: SwitchNotice<A> | null;
	/** Nothing is on screen and there is no default. */
	caughtUp: boolean;
	/** Every listed Act the Judge has not scored; when caught up, only the earlier Performed Acts. */
	unscored: A[];
	/** The Act list: the scorable Acts, plus the on-screen Act if a refresh no longer lists it. */
	options: A[];
};

/**
 * What the Judging page shows. An Act on screen stays until the Judge submits or picks another,
 * whatever the default does; with nothing on screen the default goes on screen.
 */
export function selectAct<A extends SelectableAct>({
	acts,
	defaultActId,
	selectedId,
	lastSeen
}: {
	acts: A[];
	defaultActId: string | null;
	selectedId: string | null;
	lastSeen: A | null;
}): SelectionView<A> {
	const id = selectedId ?? defaultActId;
	const selected =
		acts.find((a) => a.id === id) ?? (lastSeen && lastSeen.id === id ? lastSeen : null);

	const defaultAct = acts.find((a) => a.id === defaultActId);
	const notice: SwitchNotice<A> | null =
		defaultAct && defaultAct.id !== selected?.id
			? {
					act: defaultAct,
					kind: defaultAct.status === 'justPerformed' ? 'justPerformed' : 'onStage'
				}
			: null;

	return {
		selected,
		notice,
		caughtUp: !selected && defaultActId === null,
		unscored: acts,
		options: selected && !acts.includes(selected) ? [selected, ...acts] : acts
	};
}
