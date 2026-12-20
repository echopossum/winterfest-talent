import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { and, asc, eq, or, sql } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { account, acts, scorecards, session, signInLock, user } from '../db/schema.ts';
import type { Actor, Role } from './actor.ts';
import { notWithdrawn } from './act-queries.ts';
import { bulkWithdrawForAccount } from './act-lifecycle.ts';
import { assertCanEnter } from './areas.ts';
import { DomainError } from './errors.ts';
import { limits, minPasswordLength, tooLong } from './limits.ts';

/**
 * The role a brand-new account starts with: Admin for the configured initial admin email, but only
 * while the show has no Admin; otherwise none.
 */
export async function roleForNewAccount(
	db: Db,
	email: string,
	initialAdminEmail: string
): Promise<Role | null> {
	const configured = initialAdminEmail.trim().toLowerCase();
	if (!configured || email.trim().toLowerCase() !== configured) return null;

	const [existingAdmin] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.role, 'admin'))
		.limit(1);
	return existingAdmin ? null : 'admin';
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
				select 1 from ${acts} where ${acts.ownerId} = "user"."id" and ${notWithdrawn}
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

		if (target.role === 'judge' && input.role !== 'judge') {
			const [card] = await tx
				.select({ id: scorecards.id })
				.from(scorecards)
				.where(eq(scorecards.judgeId, input.userId))
				.limit(1);
			if (card) {
				throw new DomainError(
					'validation_failure',
					'This Judge has Scorecards. Delete them before removing the Judge role.'
				);
			}
		}

		if (input.role !== null && input.role !== target.role && !input.confirm) {
			const [active] = await tx
				.select({ id: acts.id })
				.from(acts)
				.where(and(eq(acts.ownerId, input.userId), notWithdrawn))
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

function assertValidPassword(password: string) {
	if (password.length < minPasswordLength) {
		throw new DomainError(
			'validation_failure',
			`A temporary password needs at least ${minPasswordLength} characters.`
		);
	}
	if (password.length > limits.password) {
		throw new DomainError('validation_failure', tooLong('The password', limits.password));
	}
}

export type CreateAccountInput = {
	name: string;
	email: string;
	password: string;
	role?: Role | null;
};

/**
 * Creates an email-and-password account with a temporary password the Admin hands over.
 * Admin only. Writes the same rows Better Auth sign-up does, without exposing any HTTP endpoint.
 */
export async function createAccount(
	actor: Actor,
	db: Db,
	input: CreateAccountInput
): Promise<{ id: string }> {
	assertCanEnter(actor, 'admin');

	const name = input.name.trim();
	const email = input.email.trim().toLowerCase();
	if (!name) throw new DomainError('validation_failure', 'Enter a name.');
	if (name.length > limits.name) {
		throw new DomainError('validation_failure', tooLong('The name', limits.name));
	}
	if (email.length > limits.email) {
		throw new DomainError('validation_failure', tooLong('The email', limits.email));
	}
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		throw new DomainError('validation_failure', 'Enter a valid email address.');
	}
	assertValidPassword(input.password);

	const passwordHash = await hashPassword(input.password);
	const id = randomUUID();

	return db.transaction(async (tx) => {
		const [existing] = await tx.select({ id: user.id }).from(user).where(eq(user.email, email));
		if (existing) {
			throw new DomainError('validation_failure', 'An account with that email already exists.');
		}

		await tx.insert(user).values({ id, name, email, role: input.role ?? null });
		await tx.insert(account).values({
			id: randomUUID(),
			accountId: id,
			providerId: 'credential',
			userId: id,
			password: passwordHash
		});
		return { id };
	});
}

/** Sets a temporary password on an account, replacing the old one. Admin only. */
export async function resetPassword(
	actor: Actor,
	db: Db,
	input: { userId: string; password: string }
): Promise<void> {
	assertCanEnter(actor, 'admin');
	assertValidPassword(input.password);

	const passwordHash = await hashPassword(input.password);

	await db.transaction(async (tx) => {
		const [target] = await tx
			.select({ id: user.id, email: user.email })
			.from(user)
			.where(eq(user.id, input.userId));
		if (!target) throw new DomainError('validation_failure', 'That account does not exist.');

		const updated = await tx
			.update(account)
			.set({ password: passwordHash })
			.where(and(eq(account.userId, input.userId), eq(account.providerId, 'credential')))
			.returning({ id: account.id });
		if (updated.length === 0) {
			await tx.insert(account).values({
				id: randomUUID(),
				accountId: input.userId,
				providerId: 'credential',
				userId: input.userId,
				password: passwordHash
			});
		}
		// Signs the user out everywhere so the old credentials stop working.
		await tx.delete(session).where(eq(session.userId, input.userId));
		// A locked-out account can sign in straight away with the new password.
		await tx.delete(signInLock).where(eq(signInLock.email, target.email.trim().toLowerCase()));
	});
}

/**
 * Deletes an account. Admin only. Any Act it owns is detached and kept, so its Stage Number stays
 * reserved; one that has not yet Performed is also withdrawn, while a Performed Act keeps its
 * place in the Results. The last Admin cannot be deleted, and neither can an account with Scorecards
 * (as the Judge, or as the Admin who entered them) until an Admin deletes those Scorecards.
 */
export async function deleteAccount(
	actor: Actor,
	db: Db,
	input: { userId: string }
): Promise<void> {
	assertCanEnter(actor, 'admin');

	await db.transaction(async (tx) => {
		// Lock every Admin row so concurrent deletions can not both pass the last-Admin check.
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
		if (target.role === 'admin' && admins.length <= 1) throw new DomainError('last_admin');

		// Scorecards belong to the Judge and record who entered them, so deleting either account
		// would silently change Act Scores.
		const [card] = await tx
			.select({ id: scorecards.id })
			.from(scorecards)
			.where(or(eq(scorecards.judgeId, input.userId), eq(scorecards.enteredById, input.userId)))
			.limit(1);
		if (card) {
			throw new DomainError(
				'validation_failure',
				'This account has Scorecards (its own, or entered on a Judge’s behalf). Delete them before deleting the account.'
			);
		}

		await bulkWithdrawForAccount(tx, input.userId);
		await tx.update(acts).set({ ownerId: null }).where(eq(acts.ownerId, input.userId));
		await tx.delete(user).where(eq(user.id, input.userId));
	});
}
