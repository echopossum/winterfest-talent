import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';

const id = v.pipe(v.string(), v.uuid());

/** Every Scorecard for an Act with its scores and edit stamps. Admin only. */
export const getActScorecards = query(id, (actId) =>
	runAsActor((actor, db) => show.listScorecardsForAct(actor, db, actId))
);

// The domain module enforces the real rules (ranges, required Categories); this checks the shape.
const editInput = v.object({
	actId: id,
	scorecardId: id,
	scores: v.array(
		v.object({
			categoryId: v.pipe(v.number(), v.integer()),
			score: v.nullable(v.number())
		})
	)
});

export const editScorecard = command(editInput, async ({ actId, ...input }) => {
	const result = await runAsActor((actor, db) => show.editScorecard(actor, db, input));
	await getActScorecards(actId).refresh();
	return result;
});

export const deleteScorecard = command(
	v.object({ actId: id, scorecardId: id }),
	async ({ actId, scorecardId }) => {
		await runAsActor((actor, db) => show.deleteScorecard(actor, db, { scorecardId }));
		await getActScorecards(actId).refresh();
	}
);
