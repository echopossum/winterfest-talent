import { asc, count, eq, sql } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, scorecards, scorecardScores, user } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { notWithdrawn } from './act-lifecycle.ts';
import { assertCanEnter } from './areas.ts';
import { scorecardTotalSql } from './scorecard-queries.ts';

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

	const totals = db
		.select({
			actId: scorecards.actId,
			scorecardId: scorecards.id,
			total: scorecardTotalSql.as('total')
		})
		.from(scorecards)
		.innerJoin(scorecardScores, eq(scorecardScores.scorecardId, scorecards.id))
		.groupBy(scorecards.actId, scorecards.id)
		.as('totals');

	const rows = await db
		.select({
			id: acts.id,
			stageNumber: acts.stageNumber,
			firstName: acts.firstName,
			lastName: acts.lastName,
			email: acts.email,
			phone: acts.phone,
			actScore: sql<number>`coalesce(sum(${totals.total}), 0)::int`,
			scorecardCount: sql<number>`count(${totals.scorecardId})::int`
		})
		.from(acts)
		.leftJoin(totals, eq(totals.actId, acts.id))
		.where(notWithdrawn)
		.groupBy(acts.id)
		.orderBy(sql`coalesce(sum(${totals.total}), 0) desc`, asc(acts.stageNumber));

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
