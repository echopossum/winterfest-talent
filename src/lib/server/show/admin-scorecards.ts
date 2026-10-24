import { asc, eq, inArray } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Db } from '../db/client.ts';
import { category, scorecards, scorecardScores, user } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';
import { completeScores, type ScoreInput } from './scorecards.ts';

export type AdminScorecard = {
	id: string;
	actId: string;
	judgeId: string;
	judgeName: string;
	enteredById: string;
	enteredByName: string;
	createdAt: Date;
	lastEditedById: string | null;
	lastEditedByName: string | null;
	lastEditedAt: Date | null;
	total: number;
	scores: { categoryId: number; categoryName: string; maximum: number; score: number }[];
};

/**
 * Replaces a Scorecard's scores (same validation as submission) and records the Admin as last
 * editor with a timestamp. The Judge and entered-by are unchanged. Admin only.
 */
export async function editScorecard(
	actor: Actor,
	db: Db,
	{ scorecardId, scores }: { scorecardId: string; scores: ScoreInput[] }
): Promise<{ total: number }> {
	assertCanEnter(actor, 'admin');
	const editorId = actor.kind === 'user' ? actor.userId : '';

	return db.transaction(async (tx) => {
		const [card] = await tx
			.select({ id: scorecards.id })
			.from(scorecards)
			.where(eq(scorecards.id, scorecardId))
			.for('update');
		if (!card) throw new DomainError('validation_failure', 'That Scorecard no longer exists.');

		const rows = completeScores(await tx.select().from(category), scores);
		await tx.delete(scorecardScores).where(eq(scorecardScores.scorecardId, scorecardId));
		await tx.insert(scorecardScores).values(rows.map((r) => ({ ...r, scorecardId })));
		await tx
			.update(scorecards)
			.set({ lastEditedById: editorId, lastEditedAt: new Date() })
			.where(eq(scorecards.id, scorecardId));
		return { total: rows.reduce((sum, r) => sum + r.score, 0) };
	});
}

/**
 * Deletes a Scorecard, freeing that Judge's slot for the Act. Categories Locked is derived from
 * the existence of Scorecards, so deleting the last one unlocks Categories. Admin only.
 */
export async function deleteScorecard(
	actor: Actor,
	db: Db,
	{ scorecardId }: { scorecardId: string }
): Promise<void> {
	assertCanEnter(actor, 'admin');

	const deleted = await db
		.delete(scorecards)
		.where(eq(scorecards.id, scorecardId))
		.returning({ id: scorecards.id });
	if (deleted.length === 0) {
		throw new DomainError('validation_failure', 'That Scorecard no longer exists.');
	}
}

/** Every Scorecard for an Act with its per-Category scores, oldest first. Admin only. */
export async function listScorecardsForAct(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminScorecard[]> {
	assertCanEnter(actor, 'admin');

	const judge = alias(user, 'judge');
	const enteredBy = alias(user, 'entered_by');
	const editor = alias(user, 'editor');
	const cards = await db
		.select({
			id: scorecards.id,
			actId: scorecards.actId,
			judgeId: scorecards.judgeId,
			judgeName: judge.name,
			enteredById: scorecards.enteredById,
			enteredByName: enteredBy.name,
			createdAt: scorecards.createdAt,
			lastEditedById: scorecards.lastEditedById,
			lastEditedByName: editor.name,
			lastEditedAt: scorecards.lastEditedAt
		})
		.from(scorecards)
		.innerJoin(judge, eq(judge.id, scorecards.judgeId))
		.innerJoin(enteredBy, eq(enteredBy.id, scorecards.enteredById))
		.leftJoin(editor, eq(editor.id, scorecards.lastEditedById))
		.where(eq(scorecards.actId, actId))
		.orderBy(asc(scorecards.createdAt), asc(scorecards.id));
	if (cards.length === 0) return [];

	const scoreRows = await db
		.select({
			scorecardId: scorecardScores.scorecardId,
			categoryId: category.id,
			categoryName: category.name,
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
		const scores = scoreRows
			.filter((r) => r.scorecardId === card.id)
			.map(({ scorecardId: _, ...rest }) => rest);
		return { ...card, scores, total: scores.reduce((sum, s) => sum + s.score, 0) };
	});
}
