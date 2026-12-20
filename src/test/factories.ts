import { randomUUID } from 'node:crypto';
import { acts, user } from '#lib/server/db/schema.ts';
import {
	anonymous,
	moveAct,
	type ActMove,
	type Actor,
	type ActDetailsInput,
	type Role
} from '#lib/server/show/index.ts';
import { findAct } from '#lib/server/show/act-queries.ts';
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
 * Creates an Act owned by `owner` (a new account by default), bypassing registration rules, and
 * walks it to `status` with real moves, so it has the timestamps production would give it.
 * `at` is the clock for every move. Returns the Act and its owner.
 */
export async function anActInState(
	status: 'registered' | 'checked_in' | 'performed' | 'withdrawn',
	options: { owner?: UserActor; at?: Date } = {}
) {
	const owner = options.owner ?? (await aUserWithNoRole());
	const [registered] = await db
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
			status: 'registered'
		})
		.returning();

	const moves: Record<typeof status, [() => Promise<Actor>, ActMove][]> = {
		registered: [],
		checked_in: [[aStaffMember, 'checkIn']],
		performed: [
			[aStaffMember, 'checkIn'],
			[aStaffMember, 'markPerformed']
		],
		withdrawn: [[anAdmin, 'withdraw']]
	};
	const act = registered;
	for (const [anActor, move] of moves[status])
		await moveAct(await anActor(), db, act.id, move, { now: options.at });

	return { act: await actNow(act.id), owner };
}

/** An Act as it is stored now, with its Performers: for asserting what a move or edit did. */
export async function actNow(actId: string) {
	return (await findAct(db, actId))!;
}

/** A valid email address exactly 254 characters long. */
export const longestEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.com`;
