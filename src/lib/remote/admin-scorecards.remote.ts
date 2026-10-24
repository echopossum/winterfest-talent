import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';
import { scoresInput, uuid } from './schemas.ts';

/** Every Scorecard for an Act with its scores and edit stamps. Admin only. */
export const getActScorecards = query(uuid, (actId) =>
	runAsActor((actor, db) => show.listScorecardsForAct(actor, db, actId))
);

const editInput = v.object({ actId: uuid, scorecardId: uuid, scores: scoresInput });

export const editScorecard = command(editInput, async ({ actId, ...input }) => {
	const result = await runAsActor((actor, db) => show.editScorecard(actor, db, input));
	await getActScorecards(actId).refresh();
	return result;
});

export const deleteScorecard = command(
	v.object({ actId: uuid, scorecardId: uuid }),
	async ({ actId, scorecardId }) => {
		await runAsActor((actor, db) => show.deleteScorecard(actor, db, { scorecardId }));
		await getActScorecards(actId).refresh();
	}
);
