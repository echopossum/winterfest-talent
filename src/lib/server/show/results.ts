import { count, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, user } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { notWithdrawn } from './act-queries.ts';
import { assertCanEnter } from './areas.ts';
import { actScores, listJudgingPanel, listScorecardsForAct, type ActScore } from './scorecards.ts';

export type ResultRow = {
	id: string;
	stageNumber: number;
	firstName: string;
	lastName: string;
	actScore: number;
	scorecardCount: number;
	/** Fewer Scorecards than the Judging Panel has Judges. */
	short: boolean;
	/** Competition ranking: tied Acts share a rank and the ranks they cover are skipped. */
	rank: number;
	tied: boolean;
	/** Only for Acts ranked within the top 5 (every Act tied at the cut-off included). */
	contact: { email: string; phone: string } | null;
};

const finalistCount = 5;
const noScorecards: ActScore = { actScore: 0, scorecardCount: 0 };

export type Results = {
	/** Current number of accounts with the Judge role. */
	panelSize: number;
	/** How many Acts are short of Scorecards. */
	shortCount: number;
	rows: ResultRow[];
};

/** Every non-Withdrawn Act ranked by Act Score, the sum of its Scorecard Totals. Admin only. */
export async function getResults(actor: Actor, db: Db): Promise<Results> {
	assertCanEnter(actor, 'admin');

	const [actRows, scores] = await Promise.all([
		db
			.select({
				id: acts.id,
				stageNumber: acts.stageNumber,
				firstName: acts.firstName,
				lastName: acts.lastName,
				email: acts.email,
				phone: acts.phone
			})
			.from(acts)
			.where(notWithdrawn),
		actScores(db)
	]);
	const rows = actRows
		.map((a) => ({ ...a, ...(scores.get(a.id) ?? noScorecards) }))
		.sort((x, y) => y.actScore - x.actScore || x.stageNumber - y.stageNumber);

	const [{ panelSize }] = await db
		.select({ panelSize: count() })
		.from(user)
		.where(eq(user.role, 'judge'));
	const withFlags: ResultRow[] = rows.map((r) => {
		const sameScore = (o: { actScore: number }) => o.actScore === r.actScore;
		const { email, phone, ...visible } = r;
		const rank = rows.findIndex(sameScore) + 1;
		return {
			...visible,
			rank,
			contact: rank <= finalistCount ? { email, phone } : null,
			short: r.scorecardCount < panelSize,
			tied: rows.filter(sameScore).length > 1
		};
	});

	return { panelSize, shortCount: withFlags.filter((r) => r.short).length, rows: withFlags };
}

export type JudgeScorecardTotal = { judgeId: string; judgeName: string; total: number | null };

/**
 * An Act's Scorecards read per Judge: each Judge on the panel with their Scorecard Total, or a
 * `null` total when they have no Scorecard (a missing Scorecard). A Scorecard from someone no
 * longer on the panel follows the panel. Admin only.
 */
export async function getActJudgeTotals(
	actor: Actor,
	db: Db,
	actId: string
): Promise<JudgeScorecardTotal[]> {
	assertCanEnter(actor, 'admin');
	const [panel, cards] = await Promise.all([
		listJudgingPanel(actor, db),
		listScorecardsForAct(actor, db, actId)
	]);
	const totals = new Map(cards.map((card) => [card.judgeId, card.total]));
	const panelIds = new Set(panel.map((judge) => judge.id));
	const onPanel = panel.map(({ id, name }) => ({
		judgeId: id,
		judgeName: name,
		total: totals.get(id) ?? null
	}));
	const others = cards
		.filter((card) => !panelIds.has(card.judgeId))
		.map((card) => ({ judgeId: card.judgeId, judgeName: card.judgeName, total: card.total }));
	return [...onPanel, ...others];
}
