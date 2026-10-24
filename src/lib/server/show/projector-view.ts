import { asc, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';

/** The only things the public may see about an Act. */
export type ProjectorRow = { stageNumber: number; name: string; unit: string | null };

export type ProjectorView = { onStage: ProjectorRow | null; next: ProjectorRow[]; more: number };

const NEXT_SHOWN = 10;

/**
 * The Running Order for the projector. Public: open to any actor, including anonymous, so it
 * selects only the permitted columns and shapes them here, never returning anything else.
 */
export async function projectorView(_actor: Actor, db: Db): Promise<ProjectorView> {
	const rows = await db
		.select({
			stageNumber: acts.stageNumber,
			firstName: acts.firstName,
			lastName: acts.lastName,
			unitType: acts.unitType,
			unitNumber: acts.unitNumber
		})
		.from(acts)
		.where(eq(acts.status, 'checked_in'))
		.orderBy(asc(acts.queuedAt), asc(acts.stageNumber));

	const entries: ProjectorRow[] = rows.map((row) => ({
		stageNumber: row.stageNumber,
		name: `${row.firstName} ${row.lastName.trim().charAt(0).toUpperCase()}.`,
		unit: row.unitType === 'Other' || !row.unitNumber ? null : `${row.unitType} ${row.unitNumber}`
	}));

	const [onStage = null, ...queue] = entries;
	return {
		onStage,
		next: queue.slice(0, NEXT_SHOWN),
		more: Math.max(0, queue.length - NEXT_SHOWN)
	};
}
