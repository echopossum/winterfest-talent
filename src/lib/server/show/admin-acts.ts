import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, audioTracks } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { actSearchMatches, findAct, withPerformers, type Act } from './act-queries.ts';
import { moveAct } from './act-lifecycle.ts';
import { assertCanEnter } from './areas.ts';
import { formatPhone } from './act-details.ts';

export type AdminActRow = Act & { audioFilename: string | null };

async function withAudioFilenames(db: Db, rows: Act[]): Promise<AdminActRow[]> {
	if (rows.length === 0) return [];
	const tracks = await db
		.select({ actId: audioTracks.actId, originalFilename: audioTracks.originalFilename })
		.from(audioTracks)
		.where(
			inArray(
				audioTracks.actId,
				rows.map((act) => act.id)
			)
		);
	const filenames = new Map(tracks.map((t) => [t.actId, t.originalFilename]));
	return rows.map((act) => ({ ...act, audioFilename: filenames.get(act.id) ?? null }));
}

/** Every Act in any state, by Stage Number, narrowed by the search text. Admin only. */
export async function listAllActs(
	actor: Actor,
	db: Db,
	{ query }: { query: string }
): Promise<AdminActRow[]> {
	assertCanEnter(actor, 'admin');

	const rows = await db
		.select()
		.from(acts)
		.where(and(...actSearchMatches(query)))
		.orderBy(asc(acts.stageNumber));

	return withAudioFilenames(db, await withPerformers(db, rows));
}

/** One Act in any state, with its Audio Track filename. Admin only; null when there is no such Act. */
export async function getActForAdmin(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminActRow | null> {
	assertCanEnter(actor, 'admin');

	const act = await findAct(db, actId);
	return act && (await withAudioFilenames(db, [act]))[0];
}

/** `getActForAdmin` with the phone formatted for display, as the Admin Act page shows it. */
export async function getAdminActView(
	actor: Actor,
	db: Db,
	actId: string
): Promise<AdminActRow | null> {
	const act = await getActForAdmin(actor, db, actId);
	return act && { ...act, phone: formatPhone(act.phone) };
}

/**
 * Withdrawn → Registered, keeping the original Stage Number. Fails when the owning account has
 * since registered another Act that is not Withdrawn.
 */
export async function restoreAct(actor: Actor, db: Db, actId: string): Promise<Act> {
	return moveAct(actor, db, actId, 'restore');
}
