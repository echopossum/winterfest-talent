import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';

/** Acts still to check in, by Stage Number, narrowed by the search text. */
export const getCheckInList = query(v.string(), (text) =>
	runAsActor((actor, db) => show.searchCheckIn(actor, db, { query: text }))
);

/** Checked In Acts in Running Order, with their positions. */
export const getRunningOrder = query(() => runAsActor(show.listRunningOrder));

const actId = v.object({ actId: v.pipe(v.string(), v.uuid()) });

export const checkInAct = command(actId, async (input) => {
	await runAsActor((actor, db) => show.checkIn(actor, db, input));
});

export const undoCheckInAct = command(actId, async (input) => {
	await runAsActor((actor, db) => show.undoCheckIn(actor, db, input));
});
