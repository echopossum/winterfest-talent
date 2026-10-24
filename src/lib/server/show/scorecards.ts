import { and, asc, desc, eq, notExists } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, category, scorecards, scorecardScores, user } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import type { Act } from './acts.ts';
import { assertCanEnter } from './areas.ts';
import type { Category } from './categories.ts';
import { withPerformers } from './check-in.ts';
import { DomainError } from './errors.ts';

/**
 * The Acts a Judge can still score: the On Stage Act first, then Performed Acts by most recent
 * performance. Withdrawn Acts and Acts the Judge already has a Scorecard for are left out.
 */
export async function listScorableActs(
	actor: Actor,
	db: Db,
	{ judgeId: chosenJudgeId }: { judgeId?: string } = {}
): Promise<Act[]> {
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
		.orderBy(desc(acts.performedAt), desc(acts.stageNumber));

	return withPerformers(db, [...unscoredOnStage, ...performed]);
}

/**
 * Whose Scorecards an actor is working on. A Judge works on their own. An Admin is never on the
 * Judging Panel, so they must choose a Judge to Score on Behalf of.
 */
async function scoringJudgeId(actor: Actor, db: Db, chosenJudgeId?: string): Promise<string> {
	if (actor.kind !== 'user') throw new DomainError('not_permitted');
	if (actor.role === 'judge') {
		if (chosenJudgeId !== undefined && chosenJudgeId !== actor.userId)
			throw new DomainError('not_permitted');
		return actor.userId;
	}
	if (actor.role !== 'admin') throw new DomainError('not_permitted');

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
	// Never null here: scoringJudgeId only returns for a user actor.
	const enteredById = (actor as { userId: string }).userId;

	try {
		let rows: { categoryId: number; score: number }[] = [];
		const id = await db.transaction(async (tx) => {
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
		return { id, total: rows.reduce((sum, r) => sum + r.score, 0) };
	} catch (e) {
		if (isDuplicateScorecard(e))
			throw new DomainError('duplicate_scorecard', 'duplicate Scorecard');
		throw e;
	}
}

/**
 * One whole-number score from 0 to its maximum for every Category: required Categories must be
 * scored, a blank Bonus Category is 0, and nothing may be scored that isn't a Category.
 */
export function completeScores(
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

type Executor = Pick<Db, 'select'>;

/** The head of the Running Order, or null when nothing is waiting to perform. */
async function onStageActId(db: Executor): Promise<string | null> {
	const [onStage] = await db
		.select({ id: acts.id })
		.from(acts)
		.where(eq(acts.status, 'checked_in'))
		.orderBy(asc(acts.queuedAt), asc(acts.stageNumber))
		.limit(1);
	return onStage?.id ?? null;
}

const onePerJudgePerAct = 'scorecards_one_per_judge_per_act';

function isDuplicateScorecard(e: unknown): boolean {
	for (let error = e; error instanceof Error; error = error.cause) {
		const pg = error as Error & { code?: string; constraint_name?: string };
		if (pg.code === '23505' && pg.constraint_name === onePerJudgePerAct) return true;
	}
	return false;
}
