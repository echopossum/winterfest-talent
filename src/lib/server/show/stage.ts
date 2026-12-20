import { asc, desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';

type ActRow = typeof acts.$inferSelect;

/** Where every Act stands relative to the stage, as raw Act rows. */
export type Stage = {
	/** The head of the Running Order, or null when nothing is waiting to perform. */
	onStage: ActRow | null;
	/** The rest of the Running Order, in queue order. */
	runningOrder: ActRow[];
	/** The newest Performed Act (never a Withdrawn one), or null. */
	justPerformed: ActRow | null;
	/** Every Performed Act, most recent performance first. */
	performed: ActRow[];
};

/**
 * Reads the stage: the On Stage Act, the rest of the Running Order, the Just Performed Act and the
 * Performed Acts. Pass the caller's transaction to read inside the lifecycle lock (ADR 0004).
 */
export async function readStage(db: Pick<Db, 'select'>): Promise<Stage> {
	const [head = null, ...rest] = await db
		.select()
		.from(acts)
		.where(eq(acts.status, 'checked_in'))
		.orderBy(asc(acts.queuedAt), asc(acts.stageNumber));

	// Most recent performance first, ties broken by the higher Stage Number.
	const performed = await db
		.select()
		.from(acts)
		.where(eq(acts.status, 'performed'))
		.orderBy(desc(acts.performedAt), desc(acts.stageNumber));

	return { onStage: head, runningOrder: rest, justPerformed: performed[0] ?? null, performed };
}
