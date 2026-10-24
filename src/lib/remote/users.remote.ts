import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';

/** Admin only: every account with its role and whether it owns an active Act. */
export const getUsers = query(() => runAsActor(show.listUsers));

/**
 * Admin only: give an account a role, or none. Returns a warning (and changes nothing)
 * when the account owns an active Act, until called again with `confirm: true`.
 */
export const setUserRole = command(
	v.object({
		userId: v.string(),
		role: v.nullable(v.picklist(['staff', 'judge', 'admin'])),
		confirm: v.optional(v.boolean())
	}),
	async (input) => {
		const result = await runAsActor((actor, db) => show.setUserRole(actor, db, input));
		await getUsers().refresh();
		return result;
	}
);
