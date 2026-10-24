import { randomUUID } from 'node:crypto';
import { acts, user } from '#lib/server/db/schema.ts';
import { anonymous, type Actor, type ActDetailsInput, type Role } from '#lib/server/show/index.ts';
import { db } from './db.ts';

export type UserActor = Extract<Actor, { kind: 'user' }>;

export function anAnonymousVisitor(): Actor {
	return anonymous;
}

/** Creates an account directly in the database (no password) and returns its actor. */
export async function anAccount(
	options: { role?: Role | null; name?: string; email?: string } = {}
): Promise<UserActor> {
	const id = randomUUID();
	const role = options.role ?? null;

	await db.insert(user).values({
		id,
		name: options.name ?? `Test ${role ?? 'user'}`,
		email: options.email ?? `${id}@example.test`,
		role
	});

	return { kind: 'user', userId: id, role };
}

export const aUserWithNoRole = () => anAccount();
export const aStaffMember = () => anAccount({ role: 'staff' });
export const aJudge = () => anAccount({ role: 'judge' });
export const anAdmin = () => anAccount({ role: 'admin' });

/** Valid registration details for a solo Act, with any fields overridden. */
export function actDetails(overrides: Partial<ActDetailsInput> = {}): ActDetailsInput {
	return {
		firstName: 'Sam',
		lastName: 'Scout',
		email: 'sam@example.test',
		phone: '(555) 123-4567',
		unitType: 'Post',
		unitNumber: '224',
		council: 'Golden Empire',
		description: '',
		performers: [],
		...overrides
	};
}

/**
 * Creates an Act directly in the database in any status, owned by `owner` (a new account by default),
 * bypassing registration rules. Returns the Act and its owner.
 */
export async function anActInState(
	status: 'registered' | 'checked_in' | 'performed' | 'withdrawn',
	options: { owner?: UserActor; at?: Date } = {}
) {
	const owner = options.owner ?? (await aUserWithNoRole());
	const now = options.at ?? new Date();
	const [act] = await db
		.insert(acts)
		.values({
			ownerId: owner.userId,
			firstName: 'Sam',
			lastName: 'Scout',
			email: 'sam@example.test',
			phone: '5551234567',
			unitType: 'Post',
			unitNumber: '224',
			council: 'Golden Empire',
			status,
			checkedInAt: status === 'checked_in' || status === 'performed' ? now : null,
			queuedAt: status === 'checked_in' ? now : null,
			performedAt: status === 'performed' ? now : null,
			withdrawnAt: status === 'withdrawn' ? now : null
		})
		.returning();

	return { act, owner };
}
