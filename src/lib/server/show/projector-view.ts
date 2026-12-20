import type { Db } from '../db/client.ts';
import { isRegistrationOpen } from './settings.ts';
import { toProjectorRow, type ProjectorRow } from './act-views.ts';
import { readStage } from './stage.ts';
import type { Actor } from './actor.ts';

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
 * shapes each Act into the permitted fields here, never returning anything else.
 */
export async function projectorView(
	_actor: Actor,
	db: Db,
	publicUrl: string
): Promise<ProjectorView> {
	const { onStage: head, runningOrder } = await readStage(db);
	const rows = head ? [head, ...runningOrder] : [];

	const entries: ProjectorRow[] = rows.map(toProjectorRow);

	const [onStage = null, ...queue] = entries;
	return {
		onStage,
		next: queue.slice(0, NEXT_SHOWN),
		more: Math.max(0, queue.length - NEXT_SHOWN),
		registrationOpen: await isRegistrationOpen(db),
		registrationUrl: publicUrl
	};
}
