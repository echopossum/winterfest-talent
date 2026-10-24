import type { Db } from '../db/client.ts';
import { settings } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { assertCanEnter } from './areas.ts';

/** Whether new Acts can register. Public: everyone may know it. A missing settings row reads as off. */
export async function isRegistrationOpen(db: Pick<Db, 'select'>): Promise<boolean> {
	const [row] = await db.select({ open: settings.registrationOpen }).from(settings);
	return row?.open ?? false;
}

/** Turns Registration Open on or off. Admin only. */
export async function setRegistrationOpen(actor: Actor, db: Db, open: boolean): Promise<void> {
	assertCanEnter(actor, 'admin');

	await db
		.insert(settings)
		.values({ id: 1, registrationOpen: open })
		.onConflictDoUpdate({ target: settings.id, set: { registrationOpen: open } });
}
