import { asc, desc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, category, scorecards, scorecardScores } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { DomainError } from './errors.ts';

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
	if (actor.kind !== 'user' || actor.role !== 'judge') throw new DomainError('not_permitted');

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
		.where(eq(scorecards.judgeId, actor.userId))
		.orderBy(desc(scorecards.createdAt), desc(acts.stageNumber));
	if (cards.length === 0) return [];

	const rows = await db
		.select({
			scorecardId: scorecardScores.scorecardId,
			categoryId: category.id,
			name: category.name,
			maximum: category.maximum,
			score: scorecardScores.score
		})
		.from(scorecardScores)
		.innerJoin(category, eq(category.id, scorecardScores.categoryId))
		.where(
			inArray(
				scorecardScores.scorecardId,
				cards.map((c) => c.id)
			)
		)
		.orderBy(asc(category.position), asc(category.id));

	return cards.map((card) => {
		const scores = rows
			.filter((r) => r.scorecardId === card.id)
			.map(({ scorecardId: _, ...rest }) => rest);
		return { ...card, scores, total: scores.reduce((sum, s) => sum + s.score, 0) };
	});
}
