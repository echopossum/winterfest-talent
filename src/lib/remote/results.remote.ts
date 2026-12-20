import { query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import { getActJudgeTotals, getResults } from '#lib/server/show/index.ts';
import { uuid } from './schemas.ts';

/** The ranked Results. Admin only. */
export const getResultsPage = query(() => runAsActor((actor, db) => getResults(actor, db)));

/** An Act's Scorecard Total from each Judge on the panel, missing Scorecards visible. Admin only. */
export const getActJudgeScorecards = query(uuid, (actId) =>
	runAsActor((actor, db) => getActJudgeTotals(actor, db, actId))
);
