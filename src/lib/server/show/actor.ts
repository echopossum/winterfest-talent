import { eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { roleEnum, user } from '../db/schema.ts';

export type Role = (typeof roleEnum.enumValues)[number];

/** Who is calling a domain operation. Every operation takes one. */
export type Actor = { kind: 'anonymous' } | { kind: 'user'; userId: string; role: Role | null };

export const anonymous: Actor = { kind: 'anonymous' };

/** The actor for a signed-in account id, or anonymous when there is none (or it no longer exists). */
export async function resolveActor(db: Db, userId: string | null | undefined): Promise<Actor> {
	if (!userId) return anonymous;

	const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId));
	if (!row) return anonymous;

	return { kind: 'user', userId, role: row.role };
}
