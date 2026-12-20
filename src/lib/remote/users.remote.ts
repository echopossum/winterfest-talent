import * as v from 'valibot';
import { command, query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';
import { limits, minPasswordLength, tooLong } from '#lib/server/show/index.ts';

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

const password = v.pipe(
	v.string(),
	v.minLength(minPasswordLength, 'Use at least 8 characters.'),
	v.maxLength(limits.password, tooLong('The password', limits.password))
);

/** Admin only: create an account with a temporary password to hand to the user. */
export const createAccount = command(
	v.object({
		name: v.pipe(v.string(), v.trim(), v.maxLength(limits.name, tooLong('The name', limits.name))),
		email: v.pipe(
			v.string(),
			v.trim(),
			v.maxLength(limits.email, tooLong('The email', limits.email))
		),
		password,
		role: v.nullable(v.picklist(['staff', 'judge', 'admin']))
	}),
	async (input) => {
		const created = await runAsActor((actor, db) => show.createAccount(actor, db, input));
		await getUsers().refresh();
		return created;
	}
);

/** Admin only: replace an account's password with a temporary one. */
export const resetPassword = command(v.object({ userId: v.string(), password }), async (input) => {
	await runAsActor((actor, db) => show.resetPassword(actor, db, input));
});

/** Admin only: delete an account, withdrawing and detaching any Act it owns. */
export const deleteAccount = command(v.object({ userId: v.string() }), async (input) => {
	await runAsActor((actor, db) => show.deleteAccount(actor, db, input));
	await getUsers().refresh();
});
