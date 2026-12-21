import { error, invalid } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import type { Db } from './db/client.ts';
import { db } from './db/index.ts';
import { DomainError, resolveActor, type Actor, type DomainErrorCode } from './show/index.ts';

// Shared by every remote function: resolve the actor from the Better Auth session,
// call the show domain module, and translate DomainErrors for SvelteKit.

type Operation<T> = (actor: Actor, db: Db) => T | Promise<T>;

const httpStatus: Record<DomainErrorCode, number> = {
	not_permitted: 403,
	validation_failure: 400,
	act_locked: 409,
	invalid_act_state: 409,
	registration_closed: 409,
	already_has_act: 409,
	categories_locked: 409,
	duplicate_scorecard: 409,
	last_admin: 409
};

/** The actor for a given account id, e.g. one that has only just signed in and is not in locals yet. */
export function actorFor(userId: string): Promise<Actor> {
	return resolveActor(db, userId);
}

export function currentActor(): Promise<Actor> {
	return resolveActor(db, getRequestEvent().locals.user?.id);
}

/** For `query` and `command` adapters: a DomainError becomes an HTTP error. */
export async function runAsActor<T>(operation: Operation<T>): Promise<T> {
	const actor = await currentActor();
	try {
		return await operation(actor, db);
	} catch (e) {
		if (!(e instanceof DomainError)) throw e;
		const status =
			e.code === 'not_permitted' && actor.kind === 'anonymous' ? 401 : httpStatus[e.code];
		error(status, { message: e.message, categoryId: e.categoryId });
	}
}

/** For `form` adapters: a DomainError becomes a form-level issue shown with the form. */
export async function runFormAsActor<T>(operation: Operation<T>): Promise<T> {
	const actor = await currentActor();
	try {
		return await operation(actor, db);
	} catch (e) {
		if (!(e instanceof DomainError)) throw e;
		invalid(e.message);
	}
}
