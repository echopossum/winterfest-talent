import { asc, eq, inArray, sql } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { category, scorecardScores } from '../db/schema.ts';

export type CategoryScore = { categoryId: number; name: string; maximum: number; score: number };

/** The same Scorecard Total as `scorecardTotal`, for aggregating in SQL. */
export const scorecardTotalSql = sql<number>`sum(${scorecardScores.score})`;

/** A Scorecard Total: the sum of its Category scores. */
export function scorecardTotal(scores: { score: number }[]): number {
	return scores.reduce((sum, s) => sum + s.score, 0);
}

/** Each Scorecard's per-Category scores, in Category order. */
async function loadScores(db: Db, scorecardIds: string[]): Promise<Map<string, CategoryScore[]>> {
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
		.where(inArray(scorecardScores.scorecardId, scorecardIds))
		.orderBy(asc(category.position), asc(category.id));

	const byScorecard = new Map<string, CategoryScore[]>();
	for (const { scorecardId, ...score } of rows) {
		byScorecard.set(scorecardId, [...(byScorecard.get(scorecardId) ?? []), score]);
	}
	return byScorecard;
}

/** Adds each Scorecard's Category scores and Scorecard Total. */
export async function withScores<T extends { id: string }>(
	db: Db,
	cards: T[]
): Promise<(T & { scores: CategoryScore[]; total: number })[]> {
	if (cards.length === 0) return [];

	const byScorecard = await loadScores(
		db,
		cards.map((c) => c.id)
	);
	return cards.map((card) => {
		const scores = byScorecard.get(card.id) ?? [];
		return { ...card, scores, total: scorecardTotal(scores) };
	});
}
