import { eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { roleEnum, user } from '../db/schema.ts';
import { DomainError } from './errors.ts';

export type Role = (typeof roleEnum.enumValues)[number];

/** Who is calling a domain operation. Every operation takes one. */
export type Actor = { kind: 'anonymous' } | { kind: 'user'; userId: string; role: Role | null };

export type UserActor = Extract<Actor, { kind: 'user' }>;

/** The signed-in account behind an actor; anonymous visitors are not permitted. */
export function requireUser(actor: Actor): UserActor {
	if (actor.kind === 'anonymous') throw new DomainError('not_permitted');
	return actor;
}

export const anonymous: Actor = { kind: 'anonymous' };

/** The actor for a signed-in account id, or anonymous when there is none (or it no longer exists). */
export async function resolveActor(db: Db, userId: string | null | undefined): Promise<Actor> {
	if (!userId) return anonymous;

	const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId));
	if (!row) return anonymous;

	return { kind: 'user', userId, role: row.role };
}
