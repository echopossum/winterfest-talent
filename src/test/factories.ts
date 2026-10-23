import { randomUUID } from 'node:crypto';
import { user } from '#lib/server/db/schema.ts';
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
