import { and, asc, desc, eq, inArray, notExists, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { isUniqueViolation, type Db, type Tx } from '../db/client.ts';
import { acts, category, scorecards, scorecardScores, user } from '../db/schema.ts';
import type { ScorableStatus } from '../../act-display.ts';
import { requireUser, type Actor } from './actor.ts';
import { onStageActId, withPerformers, withoutMediaLink, type Act } from './act-queries.ts';
import { lockActLifecycle } from './act-lifecycle.ts';
import { assertCanEnter, assertIsJudge, canEnter } from './areas.ts';
import { lockCategories, type Category } from './categories.ts';
import { DomainError } from './errors.ts';

/** Most recent performance first, ties broken by the higher Stage Number. */
const mostRecentPerformance = [desc(acts.performedAt), desc(acts.stageNumber)];

/** An Act a Judge can score, with where it stands in the show. */
export type ScorableAct = Omit<Act, 'mediaLink' | 'mediaLinkChangedAt' | 'status'> & {
	status: ScorableStatus;
};

/**
 * The Acts a Judge can still score, and the one to show by default. The order is the Just
 * Performed Act, the On Stage Act, then older Performed Acts by most recent performance. Withdrawn
 * Acts and Acts the Judge already has a Scorecard for are left out. The default is the Just
 * Performed Act if listed, otherwise the On Stage Act if listed, otherwise null.
 */
export async function listScorableActs(
	actor: Actor,
	db: Db,
	{ judgeId: chosenJudgeId }: { judgeId?: string } = {}
): Promise<{ acts: ScorableAct[]; defaultActId: string | null }> {
	assertCanEnter(actor, 'judging');
	const judgeId = await scoringJudgeId(actor, db, chosenJudgeId);

	const notScoredByJudge = notExists(
		db
			.select({ one: scorecards.id })
			.from(scorecards)
			.where(and(eq(scorecards.actId, acts.id), eq(scorecards.judgeId, judgeId)))
	);

	// The On Stage Act is the head of the Running Order whether or not this Judge has scored it.
	const onStageId = await onStageActId(db);
	const unscoredOnStage = onStageId
		? await db
				.select()
				.from(acts)
				.where(and(eq(acts.id, onStageId), notScoredByJudge))
		: [];
	const performed = await db
		.select()
		.from(acts)
		.where(and(eq(acts.status, 'performed'), notScoredByJudge))
		.orderBy(...mostRecentPerformance);

	// Just Performed is the same for every Judge, so it is found among all Performed Acts.
	const [latest] = await db
		.select({ id: acts.id })
		.from(acts)
		.where(eq(acts.status, 'performed'))
		.orderBy(...mostRecentPerformance)
		.limit(1);
	const justPerformedId = latest?.id ?? null;

	// The newest Performed Act leads when it is Just Performed, so the order is stable.
	const justPerformed = performed.filter((a) => a.id === justPerformedId);
	const older = performed.filter((a) => a.id !== justPerformedId);
	const scorable = await withPerformers(db, [...justPerformed, ...unscoredOnStage, ...older]);
	const statusOf = (id: string): ScorableStatus =>
		id === justPerformedId ? 'justPerformed' : id === onStageId ? 'onStage' : 'performed';
	const listed: ScorableAct[] = scorable.map((act) => ({
		...withoutMediaLink(act), // Judges see nothing about media.
		status: statusOf(act.id)
	}));
	const defaultAct =
		listed.find((a) => a.status === 'justPerformed') ?? listed.find((a) => a.status === 'onStage');
	return { acts: listed, defaultActId: defaultAct?.id ?? null };
}

/**
 * Whose Scorecards an actor is working on. A Judge works on their own. An Admin is never on the
 * Judging Panel, so they must choose a Judge to Score on Behalf of.
 */
async function scoringJudgeId(actor: Actor, db: Db, chosenJudgeId?: string): Promise<string> {
	assertCanEnter(actor, 'judging');
	const scorer = requireUser(actor);
	if (!canEnter(scorer, 'admin')) {
		if (chosenJudgeId !== undefined && chosenJudgeId !== scorer.userId)
			throw new DomainError('not_permitted');
		return scorer.userId;
	}

	if (!chosenJudgeId) throw new DomainError('validation_failure', 'Choose a Judge to score for.');
	const [chosen] = await db
		.select({ role: user.role })
		.from(user)
		.where(eq(user.id, chosenJudgeId));
	if (chosen?.role !== 'judge')
		throw new DomainError('validation_failure', 'That account is not a Judge.');
	return chosenJudgeId;
}

/** The Judging Panel, for the Admin's "Scoring for" picker. Admin only. */
export async function listJudgingPanel(
	actor: Actor,
	db: Db
): Promise<{ id: string; name: string }[]> {
	assertCanEnter(actor, 'admin');
	return db
		.select({ id: user.id, name: user.name })
		.from(user)
		.where(eq(user.role, 'judge'))
		.orderBy(asc(user.name), asc(user.id));
}

/** Every Category in position order, for the Scorecard form. */
export async function listScoringCategories(actor: Actor, db: Db): Promise<Category[]> {
	assertCanEnter(actor, 'judging');

	return db
		.select({
			id: category.id,
			name: category.name,
			maximum: category.maximum,
			bonus: category.bonus
		})
		.from(category)
		.orderBy(asc(category.position), asc(category.id));
}

/**
 * Runs a Scorecard write (submit, edit or delete) in a transaction holding the shared Categories
 * lock, so every write is safe against Category changes by one visible rule (ADR 0005). Submitting
 * also passes `lifecycleLock` to take the Act lifecycle lock first, in the ADR 0004 order.
 */
function scorecardWrite<T>(
	db: Db,
	{ lifecycleLock }: { lifecycleLock?: boolean },
	fn: (tx: Tx) => Promise<T>
): Promise<T> {
	return db.transaction(async (tx) => {
		if (lifecycleLock) await lockActLifecycle(tx);
		await lockCategories(tx, 'score');
		return fn(tx);
	});
}

export type ScoreInput = { categoryId: number; score: number | null };

/** A Judge's Scorecard for one Act. A blank Bonus Category is scored as 0. */
export async function submitScorecard(
	actor: Actor,
	db: Db,
	{
		actId,
		scores,
		judgeId: chosenJudgeId
	}: { actId: string; scores: ScoreInput[]; judgeId?: string }
): Promise<{ id: string; total: number }> {
	const judgeId = await scoringJudgeId(actor, db, chosenJudgeId);
	const { userId: enteredById } = requireUser(actor);

	try {
		let rows: { categoryId: number; score: number }[] = [];
		const id = await scorecardWrite(db, { lifecycleLock: true }, async (tx) => {
			const [target] = await tx.select().from(acts).where(eq(acts.id, actId));
			const onStage = target?.status === 'checked_in' && (await onStageActId(tx)) === target.id;
			if (!target || !(onStage || target.status === 'performed')) {
				throw new DomainError(
					'invalid_act_state',
					'Only the On Stage Act or a Performed Act can be scored.'
				);
			}

			rows = completeScores(await tx.select().from(category), scores);

			const [card] = await tx
				.insert(scorecards)
				.values({ actId, judgeId, enteredById })
				.returning({ id: scorecards.id });
			await tx.insert(scorecardScores).values(rows.map((r) => ({ ...r, scorecardId: card.id })));
			return card.id;
		});
		return { id, total: scorecardTotal(rows) };
	} catch (e) {
		if (isUniqueViolation(e, 'scorecards_one_per_judge_per_act'))
			throw new DomainError('duplicate_scorecard');
		throw e;
	}
}

/**
 * One whole-number score from 0 to its maximum for every Category: required Categories must be
 * scored, a blank Bonus Category is 0, and nothing may be scored that isn't a Category.
 */
function completeScores(
	categories: (typeof category.$inferSelect)[],
	scores: ScoreInput[]
): { categoryId: number; score: number }[] {
	const invalid = (message: string) => new DomainError('validation_failure', message);
	if (categories.length === 0) throw invalid('There are no Categories to score.');
	const byId = new Map<number, number | null>();
	for (const { categoryId, score } of scores) {
		if (!categories.some((c) => c.id === categoryId))
			throw invalid('That Category does not exist.');
		if (byId.has(categoryId)) throw invalid('Each Category can only be scored once.');
		byId.set(categoryId, score);
	}

	return categories.map((c) => {
		const score = byId.get(c.id) ?? null;
		if (score === null) {
			if (!c.bonus) throw invalid(`Score ${c.name}.`);
			return { categoryId: c.id, score: 0 };
		}
		if (!Number.isInteger(score) || score < 0 || score > c.maximum) {
			throw invalid(`${c.name} must be a whole number from 0 to ${c.maximum}.`);
		}
		return { categoryId: c.id, score };
	});
}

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
	const admin = requireUser(actor);

	return scorecardWrite(db, {}, async (tx) => {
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
			.set({ lastEditedById: admin.userId, lastEditedAt: new Date() })
			.where(eq(scorecards.id, scorecardId));
		return { total: scorecardTotal(rows) };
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

	await scorecardWrite(db, {}, async (tx) => {
		const deleted = await tx
			.delete(scorecards)
			.where(eq(scorecards.id, scorecardId))
			.returning({ id: scorecards.id });
		if (deleted.length === 0) {
			throw new DomainError('validation_failure', 'That Scorecard no longer exists.');
		}
	});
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
	const withTotals = await withScores(db, cards);
	return withTotals.map(({ scores, ...card }) => ({
		...card,
		scores: scores.map(({ name, ...rest }) => ({ ...rest, categoryName: name }))
	}));
}

export type MyScorecard = {
	id: string;
	actId: string;
	stageNumber: number;
	firstName: string;
	lastName: string;
	scores: CategoryScore[];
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

type CategoryScore = { categoryId: number; name: string; maximum: number; score: number };

/** A Scorecard Total: the sum of its Category scores. */
function scorecardTotal(scores: { score: number }[]): number {
	return scores.reduce((sum, s) => sum + s.score, 0);
}

export type ActScore = { actScore: number; scorecardCount: number };

/** Act Score (the sum of its Scorecard Totals) and Scorecard count for each Act that has Scorecards. */
export async function actScores(db: Db): Promise<Map<string, ActScore>> {
	const cards = await db.select({ id: scorecards.id, actId: scorecards.actId }).from(scorecards);
	const result = new Map<string, ActScore>();
	for (const { actId, total } of await withScores(db, cards)) {
		const current = result.get(actId) ?? { actScore: 0, scorecardCount: 0 };
		result.set(actId, {
			actScore: current.actScore + total,
			scorecardCount: current.scorecardCount + 1
		});
	}
	return result;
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
async function withScores<T extends { id: string }>(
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
