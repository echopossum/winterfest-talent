import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';
import { scoresInput, uuid } from './schemas.ts';

/** The Judging Panel, for the Admin's "Scoring for" picker. */
export const getJudgingPanel = query(() => runAsActor(show.listJudgingPanel));

/**
 * The Acts a Judge can still score: the On Stage Act, then Performed Acts. A Judge sees their own;
 * an Admin passes the Judge they are Scoring on Behalf of.
 */
export const getScorableActs = query(v.optional(v.string()), (judgeId) =>
	runAsActor((actor, db) => show.listScorableActs(actor, db, { judgeId }))
);

/** The Categories to score, in order. */
export const getScoringCategories = query(() => runAsActor(show.listScoringCategories));

const scorecard = v.object({
	judgeId: v.optional(v.string()),
	actId: uuid,
	scores: scoresInput
});

export const submitScorecard = command(scorecard, async (input) => {
	const result = await runAsActor((actor, db) => show.submitScorecard(actor, db, input));
	await getScorableActs(input.judgeId).refresh();
	return result;
});

/** The signed-in Judge's own submitted Scorecards, read-only. */
export const getMyScorecards = query(() => runAsActor(show.listMyScorecards));
