import { desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, scorecards } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { assertIsJudge } from './areas.ts';
import { withScores } from './scorecard-queries.ts';

export type MyScorecard = {
	id: string;
	actId: string;
	stageNumber: number;
	firstName: string;
	lastName: string;
	scores: { categoryId: number; name: string; maximum: number; score: number }[];
	total: number;
};

/**
 * Every Scorecard the acting Judge holds, most recent first, including any an Admin entered on
 * their behalf. Only Judges have Scorecards, and no Judge can see another's.
 */
export async function listMyScorecards(actor: Actor, db: Db): Promise<MyScorecard[]> {
	const judge = assertIsJudge(actor);

	const cards = await db
		.select({
			id: scorecards.id,
			actId: acts.id,
			stageNumber: acts.stageNumber,
			firstName: acts.firstName,
			lastName: acts.lastName
		})
		.from(scorecards)
		.innerJoin(acts, eq(acts.id, scorecards.actId))
		.where(eq(scorecards.judgeId, judge.userId))
		.orderBy(desc(scorecards.createdAt), desc(acts.stageNumber));
	return withScores(db, cards);
}
