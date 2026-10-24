import { and, asc, eq, ne, sql } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts, user } from '../db/schema.ts';
import type { Actor, Role } from './actor.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';

/** The role a brand-new account starts with: Admin for the configured initial admin email, otherwise none. */
export function roleForNewAccount(email: string, initialAdminEmail: string): Role | null {
	const configured = initialAdminEmail.trim().toLowerCase();
	if (!configured) return null;

	return email.trim().toLowerCase() === configured ? 'admin' : null;
}

export type UserSummary = {
	id: string;
	name: string;
	email: string;
	role: Role | null;
	hasActiveAct: boolean;
};

/** Every account, for the Admin Users page. Admin only. */
export async function listUsers(actor: Actor, db: Db): Promise<UserSummary[]> {
	assertCanEnter(actor, 'admin');

	const rows = await db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			role: user.role,
			hasActiveAct: sql<boolean>`exists (
				select 1 from ${acts} where ${acts.ownerId} = "user"."id" and ${acts.status} <> 'withdrawn'
			)`
		})
		.from(user)
		.orderBy(asc(user.name), asc(user.email));

	return rows;
}

export type SetUserRoleResult = { status: 'changed' } | { status: 'warning'; message: string };

/**
 * Gives an account a role (or none). Admin only; an account has at most one role.
 * Giving a role to an account that owns a non-Withdrawn Act returns a warning instead,
 * unless `confirm` is set. The last Admin cannot lose the Admin role.
 */
export async function setUserRole(
	actor: Actor,
	db: Db,
	input: { userId: string; role: Role | null; confirm?: boolean }
): Promise<SetUserRoleResult> {
	assertCanEnter(actor, 'admin');

	return db.transaction(async (tx) => {
		// Lock every Admin row so concurrent demotions can't both pass the last-Admin check.
		const admins = await tx
			.select({ id: user.id })
			.from(user)
			.where(eq(user.role, 'admin'))
			.for('update');

		const [target] = await tx
			.select({ role: user.role })
			.from(user)
			.where(eq(user.id, input.userId))
			.for('update');
		if (!target) throw new DomainError('validation_failure', 'That account does not exist.');

		if (target.role === 'admin' && input.role !== 'admin' && admins.length <= 1) {
			throw new DomainError('last_admin');
		}

		if (input.role !== null && input.role !== target.role && !input.confirm) {
			const [active] = await tx
				.select({ id: acts.id })
				.from(acts)
				.where(and(eq(acts.ownerId, input.userId), ne(acts.status, 'withdrawn')))
				.limit(1);
			if (active) {
				return {
					status: 'warning',
					message: 'This account owns an active Act. Give it a role anyway?'
				} as const;
			}
		}

		await tx.update(user).set({ role: input.role }).where(eq(user.id, input.userId));
		return { status: 'changed' } as const;
	});
}
