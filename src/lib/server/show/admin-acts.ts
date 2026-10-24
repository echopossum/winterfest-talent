import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, audioTracks } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { actSearchMatches, withPerformers, type Act } from './act-queries.ts';
import { isSecondActiveAct } from './acts.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';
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

	const rows = await db.select().from(acts).where(eq(acts.id, actId));
	return (await withAudioFilenames(db, await withPerformers(db, rows)))[0] ?? null;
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
	assertCanEnter(actor, 'admin');

	try {
		const [act] = await db
			.update(acts)
			.set({
				status: 'registered',
				withdrawnAt: null,
				checkedInAt: null,
				queuedAt: null,
				performedAt: null
			})
			.where(and(eq(acts.id, actId), eq(acts.status, 'withdrawn')))
			.returning();
		if (!act) throw new DomainError('invalid_act_state', 'This Act is not Withdrawn.');

		return (await withPerformers(db, [act]))[0];
	} catch (e) {
		if (isSecondActiveAct(e)) {
			throw new DomainError(
				'already_has_act',
				'This account already has another Act, so this one cannot be restored.'
			);
		}
		throw e;
	}
}
