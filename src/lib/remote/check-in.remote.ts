import { command, query, requested } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';
import { actIdInput } from './schemas.ts';

/** Acts still to check in, by Stage Number. */
export const getCheckInList = query(() => runAsActor(show.listCheckIn));

/** Checked In Acts in Running Order, with their positions. */
export const getRunningOrder = query(() => runAsActor(show.listRunningOrder));

export const checkInAct = command(actIdInput, async (input) => {
	await runAsActor((actor, db) => show.moveAct(actor, db, input.actId, 'checkIn'));
	await refreshCheckIn();
});

export const undoCheckInAct = command(actIdInput, async (input) => {
	await runAsActor((actor, db) => show.moveAct(actor, db, input.actId, 'undoCheckIn'));
	await refreshCheckIn();
});

// SvelteKit fails, with a 400, any query the client passes to `.updates()` that the command
// doesn't refresh.
async function refreshCheckIn() {
	await Promise.all([requested(getCheckInList, 5).refreshAll(), getRunningOrder().refresh()]);
}
