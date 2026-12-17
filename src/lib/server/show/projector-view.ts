import { unitLabel } from '../../act-display.ts';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import { isRegistrationOpen } from './settings.ts';
import { runningOrder } from './act-queries.ts';
import type { Actor } from './actor.ts';

/** The only things the public may see about an Act. */
export type ProjectorRow = { stageNumber: number; name: string; unit: string | null };

export type ProjectorView = {
	onStage: ProjectorRow | null;
	next: ProjectorRow[];
	more: number;
	registrationOpen: boolean;
	registrationUrl: string;
};

const NEXT_SHOWN = 3;

/**
 * The Running Order for the projector. Public: open to any actor, including anonymous, so it
 * selects only the permitted columns and shapes them here, never returning anything else.
 */
export async function projectorView(
	_actor: Actor,
	db: Db,
	publicUrl: string
): Promise<ProjectorView> {
	const rows = await db
		.select({
			stageNumber: acts.stageNumber,
			firstName: acts.firstName,
			lastName: acts.lastName,
			unitType: acts.unitType,
			unitNumber: acts.unitNumber
		})
		.from(acts)
		.where(runningOrder.where)
		.orderBy(...runningOrder.orderBy);

	const entries: ProjectorRow[] = rows.map((row) => ({
		stageNumber: row.stageNumber,
		name: `${row.firstName} ${row.lastName.trim().charAt(0).toUpperCase()}.`,
		unit: unitLabel(row)
	}));

	const [onStage = null, ...queue] = entries;
	return {
		onStage,
		next: queue.slice(0, NEXT_SHOWN),
		more: Math.max(0, queue.length - NEXT_SHOWN),
		registrationOpen: await isRegistrationOpen(db),
		registrationUrl: publicUrl
	};
}
