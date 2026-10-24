import { and, eq, ne } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, audioTracks, performers } from '../db/schema.ts';
import { requireUser, type Actor } from './actor.ts';
import { withPerformers, type Act } from './act-queries.ts';
import { canEnter } from './areas.ts';
import { formatPhone, parseActDetails, type ActDetailsInput } from './act-details.ts';
import { withAudioTrack, type AudioAttachment } from './audio-upload.ts';
import { DomainError } from './errors.ts';
import { isRegistrationOpen } from './settings.ts';

export type { Act } from './act-queries.ts';

const oneActivePerOwner = 'acts_one_active_per_owner';

/** True for the Postgres error raised when the "one non-Withdrawn Act per owner" index is violated. */
export function isSecondActiveAct(e: unknown): boolean {
	for (let error = e; error instanceof Error; error = error.cause) {
		const pg = error as Error & { code?: string; constraint_name?: string };
		if (pg.code === '23505' && pg.constraint_name === oneActivePerOwner) return true;
	}
	return false;
}

type Performers = { firstName: string; lastName: string }[];
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** Replaces an Act's Performers with the given names, in order. */
async function replacePerformers(tx: Tx, actId: string, names: Performers): Promise<void> {
	await tx.delete(performers).where(eq(performers.actId, actId));
	if (names.length === 0) return;
	await tx.insert(performers).values(names.map((name, position) => ({ ...name, actId, position })));
}

/**
 * Runs `write` in a transaction. With an Audio Track attached, the file is stored in the same
 * transaction (`store`), so the Act change and the track commit or fail together.
 */
function writeActWithAudio<T>(
	db: Db,
	audio: AudioAttachment | undefined,
	write: (tx: Tx, store: (actId: string) => Promise<unknown>) => Promise<T>
): Promise<T> {
	if (audio) return withAudioTrack(db, audio, write);
	return db.transaction((tx) => write(tx, async () => undefined));
}

/** An Audio Track saved together with the Act's details. */
export type ActWriteOptions = { audio?: AudioAttachment };

/**
 * Registers a new Act owned by the signed-in actor and assigns its permanent Stage Number.
 * Requires Registration Open, and the account must not already have a non-Withdrawn Act.
 * An Audio Track, when given, is saved with the Act or not at all.
 */
export async function registerAct(
	actor: Actor,
	db: Db,
	input: ActDetailsInput,
	options: ActWriteOptions = {}
): Promise<Act> {
	const { userId } = requireUser(actor);
	if (!(await isRegistrationOpen(db))) throw new DomainError('registration_closed');

	const { performers: performerNames, ...details } = parseActDetails(input);

	try {
		return await writeActWithAudio(db, options.audio, async (tx, store) => {
			const [act] = await tx
				.insert(acts)
				.values({ ...details, ownerId: userId })
				.returning();
			await replacePerformers(tx, act.id, performerNames);
			await store(act.id);

			return { ...act, performers: performerNames };
		});
	} catch (e) {
		if (isSecondActiveAct(e)) throw new DomainError('already_has_act');
		throw e;
	}
}

type ActRow = typeof acts.$inferSelect;

/**
 * Why the owning account can't edit or withdraw an Act right now, or null when it can: only while
 * the Act is Registered and Registration Open is on. (Admins are exempt, and don't ask.)
 */
export function ownerChangeBlock(
	status: ActRow['status'],
	registrationOpen: boolean
): 'act_locked' | 'registration_closed' | null {
	if (status !== 'registered') return 'act_locked';
	return registrationOpen ? null : 'registration_closed';
}

/**
 * Loads an Act the actor is about to change. Admins may change any Act in any state; the owning
 * account only while the Act is Registered and Registration Open is on. Someone else's Act, and
 * one that does not exist, are both "not permitted".
 */
export async function loadChangeableAct(actor: Actor, db: Db, actId: string): Promise<ActRow> {
	const user = requireUser(actor);

	const [act] = await db.select().from(acts).where(eq(acts.id, actId));
	const isAdmin = canEnter(user, 'admin');
	if (!act || (!isAdmin && act.ownerId !== user.userId)) throw new DomainError('not_permitted');

	if (!isAdmin) {
		const block = ownerChangeBlock(act.status, await isRegistrationOpen(db));
		if (block) throw new DomainError(block);
	}

	return act;
}

/**
 * Replaces every detail of an Act, including its Performers. Its Stage Number and status are
 * untouched. An Audio Track, when given, replaces the current one in the same step.
 */
export async function editAct(
	actor: Actor,
	db: Db,
	actId: string,
	input: ActDetailsInput,
	options: ActWriteOptions = {}
): Promise<Act> {
	await loadChangeableAct(actor, db, actId);
	const { performers: performerNames, ...details } = parseActDetails(input);

	return writeActWithAudio(db, options.audio, async (tx, store) => {
		const [act] = await tx.update(acts).set(details).where(eq(acts.id, actId)).returning();
		await replacePerformers(tx, actId, performerNames);
		await store(actId);

		return { ...act, performers: performerNames };
	});
}

/** Marks an Act Withdrawn, keeping its Stage Number reserved. Withdrawing a Withdrawn Act changes nothing. */
export async function withdrawAct(actor: Actor, db: Db, actId: string): Promise<void> {
	const act = await loadChangeableAct(actor, db, actId);
	if (act.status === 'withdrawn') return;

	await db
		.update(acts)
		.set({ status: 'withdrawn', withdrawnAt: new Date() })
		.where(eq(acts.id, actId));
}

/** The actor's current (non-Withdrawn) Act, or null when they have none. */
export async function getMyAct(actor: Actor, db: Db): Promise<Act | null> {
	const { userId } = requireUser(actor);

	const [act] = await db
		.select()
		.from(acts)
		.where(and(eq(acts.ownerId, userId), ne(acts.status, 'withdrawn')));

	return act ? (await withPerformers(db, [act]))[0] : null;
}

/** The id of the actor's current Act. Having none is "not permitted": there is nothing of theirs to change. */
export async function requireMyActId(actor: Actor, db: Db): Promise<string> {
	const act = await getMyAct(actor, db);
	if (!act) throw new DomainError('not_permitted');
	return act.id;
}

/** Edits the actor's own current Act (see `editAct`). */
export async function editMyAct(
	actor: Actor,
	db: Db,
	input: ActDetailsInput,
	options: ActWriteOptions = {}
): Promise<Act> {
	return editAct(actor, db, await requireMyActId(actor, db), input, options);
}

/** Withdraws the actor's own current Act (see `withdrawAct`). */
export async function withdrawMyAct(actor: Actor, db: Db): Promise<void> {
	return withdrawAct(actor, db, await requireMyActId(actor, db));
}

export type MyActView = Act & {
	audioFilename: string | null;
	/** The phone formatted for display. */
	phone: string;
	/** Why the Lead Performer can't edit or withdraw the Act right now; null when they can. */
	lock: 'act_locked' | 'registration_closed' | null;
};

/** The actor's current Act as the "my Act" page shows it; null when they have none. */
export async function getMyActView(actor: Actor, db: Db): Promise<MyActView | null> {
	const act = await getMyAct(actor, db);
	if (!act) return null;

	const [track] = await db
		.select({ originalFilename: audioTracks.originalFilename })
		.from(audioTracks)
		.where(eq(audioTracks.actId, act.id));

	return {
		...act,
		audioFilename: track?.originalFilename ?? null,
		phone: formatPhone(act.phone),
		lock: ownerChangeBlock(act.status, await isRegistrationOpen(db))
	};
}
